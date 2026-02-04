import { MigrationInterface, QueryRunner, Table } from 'typeorm';

export class CreateChatMessagesTable1742803179306
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'chat_messages',
        columns: [
          {
            name: 'id',
            type: 'serial',
            isPrimary: true,
          },
          {
            name: 'message_type',
            type: 'enum',
            enum: ['text', 'image'],
          },
          {
            name: 'chat_id',
            type: 'integer',
          },
          {
            name: 'sender_id',
            type: 'integer',
          },
          {
            name: 'content',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'fileUrl',
            isNullable: true,
            type: 'text',
          },
          {
            name: 'is_read',
            type: 'boolean',
            default: false,
          },
          {
            name: 'cleared_for',
            type: 'jsonb',
            default: "'[]'", // JSON object for tracking cleared messages
          },
          {
            name: 'created_at',
            type: 'timestamp with time zone',
            default: 'now()',
          },
          {
            name: 'updated_at',
            type: 'timestamp with time zone',
            default: 'now()',
          },
        ],
        foreignKeys: [
          {
            columnNames: ['chat_id'],
            referencedColumnNames: ['id'],
            referencedTableName: 'chats',
            onDelete: 'CASCADE',
          },
          {
            columnNames: ['sender_id'],
            referencedColumnNames: ['id'],
            referencedTableName: 'users',
            onDelete: 'CASCADE',
          },
        ],
      }),
      true,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable('chat_messages');
    if (table?.foreignKeys) {
      await queryRunner.dropForeignKeys('chat_messages', table.foreignKeys);
    }
    await queryRunner.dropTable('chat_messages');
  }
}
