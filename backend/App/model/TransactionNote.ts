import { DataTypes, Sequelize, Model, Optional } from 'sequelize';
import DBConfig from '../../config/DBConfig';

export interface TransactionNoteAttributes {
    id?: number;
    transactionId: string; // TransactionHistoryModel.id or Transaction.txnId
    transactionType: 'AIRTIME_ELECTRICITY' | 'SEND_MONEY';
    note: string;
    addedByUserId: string;
    addedByUsername: string;
    createdAt?: Date;
    updatedAt?: Date;
}

type TransactionNoteCreationAttributes = Optional<TransactionNoteAttributes, 'id' | 'createdAt' | 'updatedAt'>;

class TransactionNoteModel extends Model<TransactionNoteAttributes, TransactionNoteCreationAttributes> implements TransactionNoteAttributes {
    public id!: number;
    public transactionId!: string;
    public transactionType!: 'AIRTIME_ELECTRICITY' | 'SEND_MONEY';
    public note!: string;
    public addedByUserId!: string;
    public addedByUsername!: string;
    public readonly createdAt!: Date;
    public readonly updatedAt!: Date;
}

const TransactionNote = DBConfig.define<TransactionNoteModel>('transaction_notes', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    transactionId: {
        type: DataTypes.STRING,
        allowNull: false
    },
    transactionType: {
        type: DataTypes.ENUM('AIRTIME_ELECTRICITY', 'SEND_MONEY'),
        allowNull: false
    },
    note: {
        type: DataTypes.TEXT,
        allowNull: false
    },
    addedByUserId: {
        type: DataTypes.STRING,
        allowNull: false
    },
    addedByUsername: {
        type: DataTypes.STRING,
        allowNull: false
    },
    createdAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
    },
    updatedAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
    }
}, {
    freezeTableName: true
}) as typeof TransactionNoteModel;

export default TransactionNote;

