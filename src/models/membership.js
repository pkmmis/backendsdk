import { DataTypes } from 'sequelize';

export default function Membership(sequelize) {
  const Membership = sequelize.define('Membership', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    groupId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'groups',
        key: 'id'
      }
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id'
      }
    },
    contribution_amount: {
      type: DataTypes.BIGINT,
      defaultValue: 0
    },
    joined_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW
    },
    active: {
      type: DataTypes.BOOLEAN,
      defaultValue: true
    }
  }, {
    tableName: 'memberships',
    timestamps: true,
    indexes: [
      {
        unique: true,
        fields: ['groupId', 'userId']
      }
    ]
  });

  return Membership;
}


