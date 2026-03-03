import { DataTypes, Sequelize, Model, Optional } from 'sequelize';
import DBConfig from '../../config/DBConfig';

export interface AuditTrailAttributes {
    id?: number;
    entityType: 'AIRTIME_ELECTRICITY' | 'SEND_MONEY';
    entityId: string; // transactionHistory.id or txnId depending on entity
    action: 'STATUS_UPDATE' | 'CANCEL' | 'REFUND_REQUEST' | 'REFUND_APPROVE';
    previousStatus?: string | null;
    newStatus?: string | null;
    reason?: string | null;
    performedByUserId?: string | null;
    performedByUsername?: string | null;
    metadata?: object | null;
    createdAt?: Date;
    updatedAt?: Date;
}

type AuditTrailCreationAttributes = Optional<AuditTrailAttributes, 'id' | 'previousStatus' | 'newStatus' | 'reason' | 'performedByUserId' | 'performedByUsername' | 'metadata' | 'createdAt' | 'updatedAt'>;

class AuditTrailModel extends Model<AuditTrailAttributes, AuditTrailCreationAttributes> implements AuditTrailAttributes {
    public id!: number;
    public entityType!: 'AIRTIME_ELECTRICITY' | 'SEND_MONEY';
    public entityId!: string;
    public action!: 'STATUS_UPDATE' | 'CANCEL' | 'REFUND_REQUEST' | 'REFUND_APPROVE';
    public previousStatus!: string | null;
    public newStatus!: string | null;
    public reason!: string | null;
    public performedByUserId!: string | null;
    public performedByUsername!: string | null;
    public metadata!: object | null;
    public readonly createdAt!: Date;
    public readonly updatedAt!: Date;
}

const AuditTrail = DBConfig.define<AuditTrailModel>('audit_trail', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    entityType: {
        type: DataTypes.ENUM('AIRTIME_ELECTRICITY', 'SEND_MONEY'),
        allowNull: false
    },
    entityId: {
        type: DataTypes.STRING,
        allowNull: false
    },
    action: {
        type: DataTypes.ENUM('STATUS_UPDATE', 'CANCEL', 'REFUND_REQUEST', 'REFUND_APPROVE'),
        allowNull: false
    },
    previousStatus: {
        type: DataTypes.STRING,
        allowNull: true
    },
    newStatus: {
        type: DataTypes.STRING,
        allowNull: true
    },
    reason: {
        type: DataTypes.STRING,
        allowNull: true
    },
    performedByUserId: {
        type: DataTypes.STRING,
        allowNull: true
    },
    performedByUsername: {
        type: DataTypes.STRING,
        allowNull: true
    },
    metadata: {
        type: DataTypes.JSON,
        allowNull: true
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
}) as typeof AuditTrailModel;

export default AuditTrail;


