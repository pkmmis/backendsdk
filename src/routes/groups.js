import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { sequelize } from '../db.js';

const router = express.Router();
const { Group, Membership, Property, User, Contribution, SellRequest } = sequelize.models;

// All routes require authentication
router.use(authenticate);

// Create group
router.post('/', async (req, res) => {
  try {
    const { name, description, total_target_amount } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'Group name is required' });
    }

    const group = await Group.create({
      name,
      description,
      total_target_amount: total_target_amount || 0,
      createdBy: req.user.id
    });

    // Create membership for creator
    await Membership.create({
      groupId: group.id,
      userId: req.user.id,
      contribution_amount: 0
    });

    res.status(201).json({ group });
  } catch (error) {
    console.error('Create group error:', error);
    res.status(500).json({ error: 'Failed to create group' });
  }
});

// Get all groups (only groups created by or joined by current user)
router.get('/', async (req, res) => {
  try {
    const groups = await Group.findAll({
      where: { createdBy: req.user.id },
      include: [
        {
          model: Property,
          as: 'Properties'
        },
        {
          model: Membership,
          as: 'Memberships',
          include: [{ model: User, as: 'User' }]
        }
      ],
      order: [['createdAt', 'DESC']]
    });

    res.json({ groups });
  } catch (error) {
    console.error('Get groups error:', error);
    res.status(500).json({ error: 'Failed to fetch groups' });
  }
});

// Get group by ID
router.get('/:id', async (req, res) => {
  try {
    const group = await Group.findByPk(req.params.id, {
      include: [
        {
          model: Membership,
          as: 'Memberships',
          include: [{ model: User, as: 'User' }]
        },
        {
          model: Property,
          as: 'Properties'
        }
      ]
    });

    if (!group) {
      return res.status(404).json({ error: 'Group not found' });
    }

    res.json({ group });
  } catch (error) {
    console.error('Get group error:', error);
    res.status(500).json({ error: 'Failed to fetch group' });
  }
});

// Join group or add contribution
router.post('/:id/join', async (req, res) => {
  try {
    const { contribution_amount } = req.body;
    const groupId = req.params.id;

    if (!contribution_amount || contribution_amount <= 0) {
      return res.status(400).json({ error: 'Valid contribution amount is required' });
    }

    const group = await Group.findByPk(groupId);
    if (!group) {
      return res.status(404).json({ error: 'Group not found' });
    }

    // Check if membership exists
    let membership = await Membership.findOne({
      where: { groupId, userId: req.user.id }
    });

    if (membership) {
      // Update existing membership
      membership.contribution_amount = (BigInt(membership.contribution_amount) + BigInt(contribution_amount)).toString();
      await membership.save();
    } else {
      // Create new membership
      membership = await Membership.create({
        groupId,
        userId: req.user.id,
        contribution_amount
      });
    }

    // Create contribution record
    const contribution = await Contribution.create({
      membershipId: membership.id,
      amount: contribution_amount,
      provider: 'stub',
      status: 'pending'
    });

    // Create payment intent (stub)
    const paymentIntent = {
      id: `pi_${contribution.id}`,
      client_secret: `secret_${contribution.id}`,
      provider: 'stub'
    };

    res.status(201).json({
      contribution,
      paymentIntent
    });
  } catch (error) {
    console.error('Join group error:', error);
    res.status(500).json({ error: 'Failed to join group' });
  }
});

// Create property for group
router.post('/:id/properties', async (req, res) => {
  try {
    const { name, price, description, address, purchase_date } = req.body;
    const groupId = req.params.id;

    if (!name || !price) {
      return res.status(400).json({ error: 'Property name and price are required' });
    }

    const group = await Group.findByPk(groupId);
    if (!group) {
      return res.status(404).json({ error: 'Group not found' });
    }

    // Verify group ownership
    if (group.createdBy !== req.user.id) {
      return res.status(403).json({ error: 'You can only add properties to your own groups' });
    }

    const property = await Property.create({
      groupId,
      name,
      address,
      purchase_price: price,
      purchase_date: purchase_date || new Date(),
      description,
      status: 'owned'
    });

    // Update group status
    group.status = 'property_acquired';
    await group.save();

    res.status(201).json({ property });
  } catch (error) {
    console.error('Create property error:', error);
    res.status(500).json({ error: 'Failed to create property' });
  }
});

// Create sell request
router.post('/:id/sell-requests', async (req, res) => {
  try {
    const { amount, asking_price } = req.body;
    const groupId = req.params.id;

    if (!amount || !asking_price) {
      return res.status(400).json({ error: 'Amount and asking price are required' });
    }

    // Verify user is group member
    const membership = await Membership.findOne({
      where: { groupId, userId: req.user.id }
    });

    if (!membership) {
      return res.status(403).json({ error: 'You are not a member of this group' });
    }

    // Check amount doesn't exceed contribution
    if (BigInt(amount) > BigInt(membership.contribution_amount)) {
      return res.status(400).json({ error: 'Amount exceeds your contribution' });
    }

    const sellRequest = await SellRequest.create({
      groupId,
      sellerId: req.user.id,
      amount,
      asking_price,
      status: 'open'
    });

    res.status(201).json({ sellRequest });
  } catch (error) {
    console.error('Create sell request error:', error);
    res.status(500).json({ error: 'Failed to create sell request' });
  }
});

export default router;


