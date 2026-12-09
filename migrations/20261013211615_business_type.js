exports.up = async function(knex) {
    await knex.schema.createTable('business_type', table => {
        table.increments();
        table.string('description').notNullable();
        table.integer('default_min_age').nullable();
    });

    await knex.raw('alter table business_type add constraint business_type_default_min_age_check check (default_min_age in (18, 21))');

    await knex('business_type').insert([
        { id: 1, description: 'Restaurant (casual dining)', default_min_age: null },
        { id: 2, description: 'Restaurant (fine dining)', default_min_age: null },
        { id: 3, description: 'Fast casual / counter service', default_min_age: null },
        { id: 4, description: 'Pizzeria', default_min_age: null },
        { id: 5, description: 'Bar and grill / restaurant with a bar', default_min_age: null },
        { id: 6, description: 'Brewery / taproom', default_min_age: 21 },
        { id: 7, description: 'Coffee shop / café', default_min_age: null },
        { id: 8, description: 'Bakery / dessert shop', default_min_age: null },
        { id: 9, description: 'Ice cream / frozen yogurt', default_min_age: null },
        { id: 10, description: 'Juice / smoothie bar', default_min_age: null },
        { id: 11, description: 'Tea house / bubble tea', default_min_age: null },
        { id: 12, description: 'Food hall / food truck park', default_min_age: null },
        { id: 13, description: 'Catering / private dining venue', default_min_age: null },
        { id: 14, description: 'Bowling alley', default_min_age: null },
        { id: 15, description: 'Arcade / family entertainment center', default_min_age: null },
        { id: 16, description: 'Escape room', default_min_age: null },
        { id: 17, description: 'Laser tag / paintball / airsoft', default_min_age: null },
        { id: 18, description: 'Mini golf / go-karts', default_min_age: null },
        { id: 19, description: 'Trampoline / adventure park', default_min_age: null },
        { id: 20, description: 'Axe throwing', default_min_age: 18 },
        { id: 21, description: 'Billiards / darts hall', default_min_age: null },
        { id: 22, description: 'Movie theater', default_min_age: null },
        { id: 23, description: 'Live music venue / theater / comedy club', default_min_age: null },
        { id: 24, description: 'Karaoke venue', default_min_age: null },
        { id: 25, description: 'Board game café / tabletop game store', default_min_age: null },
        { id: 26, description: 'VR arcade', default_min_age: null },
        { id: 27, description: 'Roller / ice skating rink', default_min_age: null },
        { id: 28, description: 'Gym / fitness center', default_min_age: null },
        { id: 29, description: 'Climbing gym', default_min_age: null },
        { id: 30, description: 'Yoga / pilates / dance studio', default_min_age: null },
        { id: 31, description: 'Martial arts / boxing studio', default_min_age: null },
        { id: 32, description: 'Golf course / driving range / golf simulator', default_min_age: null },
        { id: 33, description: 'Swimming facility / water park', default_min_age: null },
        { id: 34, description: 'Sports league / recreation center', default_min_age: null },
        { id: 35, description: 'Pickleball / tennis / racquet club', default_min_age: null },
        { id: 36, description: 'Ski / snowboard / tubing hill', default_min_age: null },
        { id: 37, description: 'Equipment rental (bikes, kayaks, paddleboards)', default_min_age: null },
        { id: 38, description: 'Park / nature preserve / trail outfitter', default_min_age: null },
        { id: 39, description: 'Campground / RV park', default_min_age: null },
        { id: 40, description: 'Farm / orchard / pumpkin patch / corn maze', default_min_age: null },
        { id: 41, description: 'Zoo / aquarium', default_min_age: null },
        { id: 42, description: 'Amusement park', default_min_age: null },
        { id: 43, description: 'Museum / gallery', default_min_age: null },
        { id: 44, description: 'Historic site / tour operator', default_min_age: null },
        { id: 45, description: 'Botanical garden', default_min_age: null },
        { id: 46, description: 'Cooking / baking class', default_min_age: null },
        { id: 47, description: 'Art / pottery / paint-and-sip studio', default_min_age: null },
        { id: 48, description: 'Craft / maker space', default_min_age: null },
        { id: 49, description: 'Music / dance / language lessons', default_min_age: null },
        { id: 50, description: 'Workshop / DIY studio', default_min_age: null },
        { id: 51, description: 'Spa / massage', default_min_age: null },
        { id: 52, description: 'Salon / barbershop', default_min_age: null },
        { id: 53, description: 'Nail salon', default_min_age: null },
        { id: 54, description: 'Float / sauna / wellness center', default_min_age: null },
        { id: 55, description: 'Retail store / boutique', default_min_age: null },
        { id: 56, description: 'Bookstore', default_min_age: null },
        { id: 57, description: 'Farmers market / flea market / vendor fair', default_min_age: null },
        { id: 58, description: 'Garden center / nursery', default_min_age: null },
        { id: 59, description: 'Pet services', default_min_age: null },
        { id: 60, description: 'Photography studio', default_min_age: null },
        { id: 61, description: 'Event / banquet venue', default_min_age: null },
        { id: 62, description: 'Community center / nonprofit', default_min_age: null },
        { id: 63, description: 'Faith-based organization', default_min_age: null },
        { id: 64, description: 'Library', default_min_age: null },
        { id: 65, description: 'Co-working / meeting space', default_min_age: null },
    ]);

    await knex.raw("select setval(pg_get_serial_sequence('business_type', 'id'), (select max(id) from business_type))");
};

exports.down = function(knex) {
    return knex.schema.dropTableIfExists('business_type');
};
