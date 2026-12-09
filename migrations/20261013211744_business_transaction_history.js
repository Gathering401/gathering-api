exports.up = async function(knex) {
    await knex.schema.createTable('business_transaction_history_status', table => {
        table.increments();
        table.string('description').notNullable();
    });

    await knex('business_transaction_history_status').insert([
        { id: 1, description: 'pending' },
        { id: 2, description: 'approved' },
        { id: 3, description: 'rejected' },
    ]);

    await knex.schema.createTable('business_transaction_history', table => {
        table.increments();
        table.integer('business_id').notNullable().references('id').inTable('business').onDelete('CASCADE');
        table.string('file_path').notNullable();
        table.integer('status_id').notNullable().defaultTo(1).references('id').inTable('business_transaction_history_status');
        table.decimal('average_order_value', 10, 2).nullable();
        table.text('reviewer_notes').nullable();
        table.timestamps(true, true);
        table.index('business_id');
    });
};

exports.down = async function(knex) {
    await knex.schema.dropTableIfExists('business_transaction_history');
    await knex.schema.dropTableIfExists('business_transaction_history_status');
};
