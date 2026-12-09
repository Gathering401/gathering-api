exports.up = async function(knex) {
    await knex.schema.alterTable('business', table => {
        table.integer('business_type_id').nullable().references('id').inTable('business_type');
        table.integer('min_age').nullable();
        table.integer('terms_acceptance_id').nullable().references('id').inTable('business_terms_acceptance');
        table.string('legal_name').nullable();
        table.string('sos_filing_number').nullable();
        table.boolean('verified').notNullable().defaultTo(false);
        table.dropColumn('category');
    });

    await knex.schema.alterTable('business', table => {
        table.decimal('average_cost', 10, 2).nullable().alter();
    });

    await knex.raw('alter table business add constraint business_min_age_check check (min_age in (18, 21))');
};

exports.down = async function(knex) {
    await knex.raw('alter table business drop constraint if exists business_min_age_check');

    await knex('business').whereNull('average_cost').update({ average_cost: 0 });

    await knex.schema.alterTable('business', table => {
        table.dropColumn('business_type_id');
        table.dropColumn('min_age');
        table.dropColumn('terms_acceptance_id');
        table.dropColumn('legal_name');
        table.dropColumn('sos_filing_number');
        table.dropColumn('verified');
        table.string('category', 20).notNullable().defaultTo('');
    });

    await knex.schema.alterTable('business', table => {
        table.decimal('average_cost', 10, 2).notNullable().alter();
    });
};
