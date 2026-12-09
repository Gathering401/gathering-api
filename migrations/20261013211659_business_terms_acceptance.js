exports.up = function(knex) {
    return knex.schema.createTable('business_terms_acceptance', table => {
        table.increments();
        table.boolean('accepted').notNullable().defaultTo(false);
        table.timestamp('accepted_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
        table.string('version').notNullable();
    });
};

exports.down = function(knex) {
    return knex.schema.dropTableIfExists('business_terms_acceptance');
};
