exports.up = async function(knex) {
    await knex.schema.createTable('business_content_review', table => {
        table.increments();
        table.bigInteger('business_id').notNullable().references('id').inTable('business');
        table.text('explanation').notNullable();
        table.text('rejection_reason').nullable();
        table.timestamp('created_at', {useTz: true}).notNullable().defaultTo(knex.fn.now());
    });

    await knex.schema.alterTable('business_invitation', table => {
        table.integer('content_review_id').unsigned().nullable()
            .references('id').inTable('business_content_review').onDelete('SET NULL');
    });

    await knex('business_invitation_status').insert({id: 5, description: 'Rejected'});
};

exports.down = async function(knex) {
    await knex('business_invitation_status').where({id: 5}).del();

    await knex.schema.alterTable('business_invitation', table => {
        table.dropColumn('content_review_id');
    });

    await knex.schema.dropTableIfExists('business_content_review');
};
