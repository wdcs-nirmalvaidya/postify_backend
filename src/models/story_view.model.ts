import { Model, DataTypes } from 'sequelize';
import sequelize from '../config/database';

class StoryView extends Model {
    public id!: string;
    public story_id!: string;
    public user_id!: string;
    public viewed_at!: Date;
}

StoryView.init(
    {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true,
        },
        story_id: {
            type: DataTypes.UUID,
            allowNull: false,
            references: {
                model: 'stories',
                key: 'id',
            },
            onDelete: 'CASCADE',
        },
        user_id: {
            type: DataTypes.UUID,
            allowNull: false,
            references: {
                model: 'users',
                key: 'id',
            },
            onDelete: 'CASCADE',
        },
        viewed_at: {
            type: DataTypes.DATE,
            defaultValue: DataTypes.NOW,
        },
    },
    {
        sequelize,
        modelName: 'StoryView',
        tableName: 'story_views',
        timestamps: false,
        indexes: [
            {
                unique: true,
                fields: ['story_id', 'user_id'],
            },
        ],
    }
);

export default StoryView;
