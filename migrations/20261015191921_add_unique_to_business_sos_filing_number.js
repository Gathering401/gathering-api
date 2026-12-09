exports.up = function(knex) {
    return knex.schema.alterTable('business', table => {
        table.unique('sos_filing_number');
    });
};

exports.down = function(knex) {
    return knex.schema.alterTable('business', table => {
        table.dropUnique('sos_filing_number');
    });
};
