import express from 'express';
import { authenticate, requireAdmin } from '../middleware/auth.js';
import { sequelize } from '../db.js';
import { Op } from 'sequelize';

const router = express.Router();
const { Group, Property, Expense, Membership, Transaction } = sequelize.models;

// All routes require authentication and admin role
router.use(authenticate);
router.use(requireAdmin);

// Process property sale
router.post('/groups/:id/property/:pid/sell', async (req, res) => {
  const transaction = await sequelize.transaction();

  try {
    const { sale_price, sale_date, deductions = [] } = req.body;
    const groupId = req.params.id;
    const propertyId = req.params.pid;

    if (!sale_price || sale_price <= 0) {
      await transaction.rollback();
      return res.status(400).json({ error: 'Valid sale price is required' });
    }

    // Find group and verify ownership
    const group = await Group.findByPk(groupId, { transaction });
    if (!group) {
      await transaction.rollback();
      return res.status(400).json({ error: 'Group not found' });
    }

    // Verify group ownership
    if (group.createdBy !== req.user.id) {
      await transaction.rollback();
      return res.status(403).json({ error: 'You can only process sales for your own groups' });
    }

    // Find property
    const property = await Property.findOne({
      where: { id: propertyId, groupId },
      transaction
    });

    if (!property) {
      await transaction.rollback();
      return res.status(400).json({ error: 'Property not found' });
    }

    // Update property
    property.sale_price = sale_price;
    property.sale_date = sale_date || new Date();
    property.status = 'sold';
    await property.save({ transaction });

    // Process deductions
    let totalDeductions = BigInt(0);
    const validDeductionTypes = ['brokerage', 'visiting', 'tax', 'other'];

    for (const deduction of deductions) {
      if (deduction.amount && deduction.amount > 0) {
        const type = validDeductionTypes.includes(deduction.type) 
          ? deduction.type 
          : 'other';

        await Expense.create({
          groupId,
          amount: deduction.amount,
          type,
          description: deduction.description || `${type} deduction`,
          date: new Date()
        }, { transaction });

        totalDeductions = totalDeductions + BigInt(deduction.amount);
      }
    }

    // Calculate net proceeds
    const salePriceBigInt = BigInt(sale_price);
    const netProceeds = salePriceBigInt - totalDeductions;

    if (netProceeds < 0) {
      await transaction.rollback();
      return res.status(400).json({ error: 'Deductions exceed sale price' });
    }

    // Get all memberships with contributions
    const memberships = await Membership.findAll({
      where: {
        groupId,
        active: true,
        contribution_amount: { [Op.gt]: 0 }
      },
      order: [['createdAt', 'ASC']],
      lock: transaction.LOCK.UPDATE,
      transaction
    });

    if (memberships.length === 0) {
      await transaction.rollback();
      return res.status(400).json({ error: 'No contributions found for this group' });
    }

    // Calculate total contributed
    const totalContributed = memberships.reduce((sum, m) => {
      return sum + BigInt(m.contribution_amount);
    }, BigInt(0));

    if (totalContributed === BigInt(0)) {
      await transaction.rollback();
      return res.status(400).json({ error: 'Total contribution is zero' });
    }

    // Distribute profits proportionally
    let sumDistributed = BigInt(0);
    const payouts = [];

    for (const membership of memberships) {
      const contribution = BigInt(membership.contribution_amount);
      const share = Number(contribution) / Number(totalContributed);
      const payout = BigInt(Math.floor(Number(netProceeds) * share));

      if (payout > 0) {
        await Transaction.create({
          groupId,
          userId: membership.userId,
          type: 'payout',
          amount: payout.toString(),
          reference: `Property sale: ${property.name || propertyId}`
        }, { transaction });

        payouts.push({
          userId: membership.userId,
          amount: payout.toString()
        });

        sumDistributed = sumDistributed + payout;
      }
    }

    // Handle remainder (distribute remaining paise)
    let remainder = netProceeds - sumDistributed;

    if (remainder > 0) {
      // Sort by createdAt (oldest first) for remainder distribution
      const sortedMemberships = [...memberships].sort((a, b) => 
        new Date(a.createdAt) - new Date(b.createdAt)
      );

      let remainderIndex = 0;
      while (remainder > 0 && sortedMemberships.length > 0) {
        const membership = sortedMemberships[remainderIndex % sortedMemberships.length];
        
        await Transaction.create({
          groupId,
          userId: membership.userId,
          type: 'payout',
          amount: '1', // 1 paise
          reference: `Remainder distribution: ${property.name || propertyId}`
        }, { transaction });

        remainder = remainder - BigInt(1);
        remainderIndex++;
      }
    }

    // Update group status (group already fetched above)
    group.status = 'sold';
    await group.save({ transaction });

    // Commit transaction
    await transaction.commit();

    res.json({
      ok: true,
      sale_price: sale_price.toString(),
      totalDeductions: totalDeductions.toString(),
      netProceeds: netProceeds.toString(),
      payouts
    });
  } catch (error) {
    await transaction.rollback();
    console.error('Sell property error:', error);
    res.status(500).json({ error: 'Failed to process property sale', details: error.message });
  }
});

export default router;


