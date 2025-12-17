import { DataTypes } from 'sequelize';

export default function Group(sequelize) {
  const Group = sequelize.define('Group', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    total_target_amount: {
      type: DataTypes.BIGINT,
      defaultValue: 0
    },
    createdBy: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id'
      }
    },
    status: {
      type: DataTypes.ENUM('open', 'closed', 'property_acquired', 'sold'),
      defaultValue: 'open'
    }
  }, {
    tableName: 'groups',
    timestamps: true
  });

  return Group;
}




