import express from 'express';
import { sequelize } from '../db.js';

const router = express.Router();
const { Contribution, Membership, Transaction } = sequelize.models;

// Payment webhook
router.post('/webhook', async (req, res) => {
  try {
    const { contributionId, status } = req.body;

    if (!contributionId || !status) {
      return res.status(400).json({ error: 'contributionId and status are required' });
    }

    const contribution = await Contribution.findByPk(contributionId, {
      include: [{ model: Membership, as: 'Membership' }]
    });

    if (!contribution) {
      return res.status(404).json({ error: 'Contribution not found' });
    }

    // Update contribution status
    contribution.status = status;
    await contribution.save();

    // If payment completed, update membership and create transaction
    if (status === 'completed') {
      const membership = contribution.Membership;
      if (membership) {
        membership.contribution_amount = (
          BigInt(membership.contribution_amount) + BigInt(contribution.amount)
        ).toString();
        await membership.save();

        // Create transaction record
        await Transaction.create({
          groupId: membership.groupId,
          userId: membership.userId,
          type: 'contribution',
          amount: contribution.amount,
          reference: `Contribution: ${contribution.id}`
        });
      }
    }

    res.json({ ok: true });
  } catch (error) {
    console.error('Webhook error:', error);
    res.status(500).json({ error: 'Webhook processing failed' });
  }
});

export default router;


