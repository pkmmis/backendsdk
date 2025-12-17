import { Sequelize } from 'sequelize';
import dotenv from 'dotenv';

dotenv.config();

const sequelize = new Sequelize(process.env.DATABASE_URL, {
  dialect: 'postgres',
  logging: false,
  dialectOptions: {
    ssl: process.env.NODE_ENV === 'production' ? {
      require: true,
      rejectUnauthorized: false
    } : false
  }
});

// Import models
import User from './models/user.js';
import Group from './models/group.js';
import Membership from './models/membership.js';
import Property from './models/property.js';
import Expense from './models/expense.js';
import Contribution from './models/contribution.js';
import SellRequest from './models/sellRequest.js';
import Transaction from './models/transaction.js';

// Initialize models
User(sequelize);
Group(sequelize);
Membership(sequelize);
Property(sequelize);
Expense(sequelize);
Contribution(sequelize);
SellRequest(sequelize);
Transaction(sequelize);

// Get models
const { User: UserModel, Group: GroupModel, Membership: MembershipModel, 
        Property: PropertyModel, Expense: ExpenseModel, Contribution: ContributionModel,
        SellRequest: SellRequestModel, Transaction: TransactionModel } = sequelize.models;

// Define associations
// Group associations
GroupModel.hasMany(MembershipModel, { foreignKey: 'groupId', as: 'Memberships' });
GroupModel.hasMany(PropertyModel, { foreignKey: 'groupId', as: 'Properties' });
GroupModel.hasMany(ExpenseModel, { foreignKey: 'groupId', as: 'Expenses' });
GroupModel.hasMany(TransactionModel, { foreignKey: 'groupId', as: 'Transactions' });
GroupModel.belongsTo(UserModel, { foreignKey: 'createdBy', as: 'Creator' });

// User associations
UserModel.hasMany(MembershipModel, { foreignKey: 'userId', as: 'Memberships' });
UserModel.hasMany(TransactionModel, { foreignKey: 'userId', as: 'Transactions' });
UserModel.hasMany(GroupModel, { foreignKey: 'createdBy', as: 'CreatedGroups' });

// Membership associations
MembershipModel.belongsTo(GroupModel, { foreignKey: 'groupId', as: 'Group' });
MembershipModel.belongsTo(UserModel, { foreignKey: 'userId', as: 'User' });
MembershipModel.hasMany(ContributionModel, { foreignKey: 'membershipId', as: 'Contributions' });

// Property associations
PropertyModel.belongsTo(GroupModel, { foreignKey: 'groupId', as: 'Group' });

// Expense associations
ExpenseModel.belongsTo(GroupModel, { foreignKey: 'groupId', as: 'Group' });

// Contribution associations
ContributionModel.belongsTo(MembershipModel, { foreignKey: 'membershipId', as: 'Membership' });

// SellRequest associations
SellRequestModel.belongsTo(GroupModel, { foreignKey: 'groupId', as: 'Group' });
SellRequestModel.belongsTo(UserModel, { foreignKey: 'sellerId', as: 'Seller' });
SellRequestModel.belongsTo(UserModel, { foreignKey: 'buyerId', as: 'Buyer' });

// Transaction associations
TransactionModel.belongsTo(GroupModel, { foreignKey: 'groupId', as: 'Group' });
TransactionModel.belongsTo(UserModel, { foreignKey: 'userId', as: 'User' });

export { sequelize };
export default sequelize.models;




