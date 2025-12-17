import { DataTypes } from 'sequelize';

export default function Contribution(sequelize) {
  const Contribution = sequelize.define('Contribution', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    membershipId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'memberships',
        key: 'id'
      }
    },
    amount: {
      type: DataTypes.BIGINT,
      allowNull: false
    },
    provider: {
      type: DataTypes.STRING,
      allowNull: true
    },
    providerPaymentId: {
      type: DataTypes.STRING,
      allowNull: true
    },
    status: {
      type: DataTypes.ENUM('pending', 'completed', 'failed'),
      defaultValue: 'pending'
    }
  }, {
    tableName: 'contributions',
    timestamps: true
  });

  return Contribution;
}


