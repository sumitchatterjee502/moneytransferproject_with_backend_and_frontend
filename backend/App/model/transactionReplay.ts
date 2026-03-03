import { DataTypes, Sequelize, Model, Optional } from "sequelize";
import DBConfig from "../../config/DBConfig";

export interface TransactionReplayAttributes {
    id?: number;
    transaction_id: string;
    transaction_type: number;
    initiated_by_id?: number | null;
    attempt_count: number;
    last_attempt_at?: Date | null;
    status: string;
    payload?: string | null;
    response?: string | null;
    created_at?: Date;
    updated_at?: Date;
}

type TransactionReplayCreation = Optional<
    TransactionReplayAttributes,
    "id" | "attempt_count" | "created_at" | "updated_at"
>;

class TransactionReplayModel
    extends Model<TransactionReplayAttributes, TransactionReplayCreation>
    implements TransactionReplayAttributes 
{
    public id!: number;
    public transaction_id!: string;
    public transaction_type!: number;
    public initiated_by_id!: number | null;
    public attempt_count!: number;
    public last_attempt_at!: Date | null;
    public status!: string;
    public payload!: string | null;
    public response!: string | null;
    public readonly created_at!: Date;
    public readonly updated_at!: Date;
}

const TransactionReplay = DBConfig.define<TransactionReplayModel>(
    "transaction_replays",
    {
        id: {
            type: DataTypes.BIGINT.UNSIGNED,
            primaryKey: true,
            autoIncrement: true,
        },
        transaction_id: {
            type: DataTypes.STRING(128),
            allowNull: false,
        },
        transaction_type: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        initiated_by_id: {
            type: DataTypes.BIGINT.UNSIGNED,
            allowNull: true,
        },
        attempt_count: {
            type: DataTypes.INTEGER.UNSIGNED,
            allowNull: false,
            defaultValue: 0,
        },
        last_attempt_at: {
            type: DataTypes.DATE,
            allowNull: true,
        },
        status: {
            type: DataTypes.STRING(32),
            allowNull: false,
            defaultValue: "PENDING",
        },
        payload: {
            type: DataTypes.TEXT("long"),
            allowNull: true,
        },
        response: {
            type: DataTypes.TEXT("long"),
            allowNull: true,
        },
        created_at: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
        },
        updated_at: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
        },
    },
    {
        freezeTableName: true,
        underscored: true,  // Add this line - tells Sequelize to use snake_case
        timestamps: false,  // Add this line - we're manually defining created_at/updated_at
    }
) as typeof TransactionReplayModel;

export default TransactionReplay;
