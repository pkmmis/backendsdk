import { DataTypes, Op } from 'sequelize';
import bcrypt from 'bcrypt';

export default function User(sequelize) {
  const User = sequelize.define('User', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false
    },
    email: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      validate: {
        isEmail: true
      }
    },
    password_hash: {
      type: DataTypes.STRING,
      allowNull: false
    },
    role: {
      type: DataTypes.ENUM('user', 'admin', 'superadmin'),
      defaultValue: 'user'
    }
  }, {
    tableName: 'users',
    timestamps: true,
    hooks: {
      beforeCreate: async (user) => {
        if (user.password_hash && !user.password_hash.startsWith('$2')) {
          user.password_hash = await bcrypt.hash(user.password_hash, 10);
        }
      },
      beforeUpdate: async (user) => {
        if (user.changed('password_hash') && !user.password_hash.startsWith('$2')) {
          user.password_hash = await bcrypt.hash(user.password_hash, 10);
        }
      },
      afterDestroy: async (user) => {
        // If admin was deleted, check if any admin exists
        // If no admin exists, make the oldest user admin
        if (user.role === 'admin' || user.role === 'superadmin') {
          const UserModel = sequelize.models.User;
          const adminCount = await UserModel.count({ 
            where: { role: { [Op.in]: ['admin', 'superadmin'] } } 
          });
          
          if (adminCount === 0) {
            // No admin exists, make oldest user admin
            const oldestUser = await UserModel.findOne({
              order: [['createdAt', 'ASC']]
            });
            
            if (oldestUser) {
              oldestUser.role = 'admin';
              await oldestUser.save();
              console.log(`✅ Auto-promoted user ${oldestUser.email} to admin (no admin exists)`);
            }
          }
        }
      }
    }
  });

  User.prototype.verifyPassword = async function(password) {
    return await bcrypt.compare(password, this.password_hash);
  };

  return User;
}


