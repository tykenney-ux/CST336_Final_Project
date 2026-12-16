-- Grocery Shopper Helper - starter MySQL schema

-- Grocery Shopper Helper - starter MySQL schema
--
-- Assumes the database already exists. This example uses a new Heroku
-- application with the JawsDB MySQL add-on provisioned.
--
-- JawsDB provides the database name, host, port, username, and password
-- through the JAWSDB_URL Heroku config variable.
--
-- Connect to the JawsDB database before running this script.
-- This script creates tables and some seed data only; it does not create a
-- database or grant user privileges.

/*
-- WARNING: This permanently deletes all data in these tables.
-- Be careful, do not uncomment unless you really realy want
-- all of your tables removed

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS
  shopping_list_items,
  shopping_lists,
  meal_plan_items,
  meal_plans,
  search_history,
  user_allergens,
  food_items,
  allergens,
  users;

SET FOREIGN_KEY_CHECKS = 1;
*/

-- user table
CREATE TABLE IF NOT EXISTS users (
  user_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  username VARCHAR(50) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  allergies TEXT NULL,
  additional_notes TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id),
  UNIQUE KEY uq_users_username (username)
);

-- Known allergen choices, such as peanuts or milk.
CREATE TABLE IF NOT EXISTS allergens (
  allergen_id SMALLINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  icon VARCHAR(100) NOT NULL,
  PRIMARY KEY (allergen_id),
  UNIQUE KEY uq_allergens_name (name)

);

-- Many-to-many relationship between users and their known allergens.
CREATE TABLE IF NOT EXISTS user_allergens (
  user_id BIGINT UNSIGNED NOT NULL,
  allergen_id SMALLINT UNSIGNED NOT NULL,
  PRIMARY KEY (user_id, allergen_id),
  CONSTRAINT fk_user_allergens_user
    FOREIGN KEY (user_id) REFERENCES users (user_id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_user_allergens_allergen
    FOREIGN KEY (allergen_id) REFERENCES allergens (allergen_id)
    ON DELETE RESTRICT ON UPDATE CASCADE
);

-- Food returned by the USDA API or another food source.
CREATE TABLE IF NOT EXISTS food_items (
  food_item_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  external_source VARCHAR(50) NOT NULL DEFAULT 'USDA',
  external_food_id VARCHAR(100) NOT NULL,
  name VARCHAR(255) NOT NULL,
  brand VARCHAR(255) NULL,
  ingredients TEXT NULL,
  nutrition_json JSON NULL,
  allergen_text TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (food_item_id),
  UNIQUE KEY uq_food_external (external_source, external_food_id),
  KEY idx_food_name (name)
);

-- A user's search history
CREATE TABLE IF NOT EXISTS search_history (
  search_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  food_item_id BIGINT UNSIGNED NOT NULL,
  searched_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (search_id),
  KEY idx_search_user_date (user_id, searched_at),
  CONSTRAINT fk_search_user
    FOREIGN KEY (user_id) REFERENCES users (user_id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_search_food
    FOREIGN KEY (food_item_id) REFERENCES food_items (food_item_id)
    ON DELETE RESTRICT ON UPDATE CASCADE
);

-- A user can create multiple named meal plans, such as "Lasagna recipe"
CREATE TABLE IF NOT EXISTS meal_plans (
  meal_plan_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  name VARCHAR(100) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (meal_plan_id),
  KEY idx_meal_plans_user (user_id),
  CONSTRAINT fk_meal_plans_user
    FOREIGN KEY (user_id) REFERENCES users (user_id)
    ON DELETE CASCADE ON UPDATE CASCADE
);

-- Foods belonging to a meal plan
CREATE TABLE IF NOT EXISTS meal_plan_items (
  meal_plan_item_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  meal_plan_id BIGINT UNSIGNED NOT NULL,
  food_item_id BIGINT UNSIGNED NOT NULL,
  quantity DECIMAL(10,2) NOT NULL DEFAULT 1.00,
  notes VARCHAR(255) NULL,
  added_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (meal_plan_item_id),
  UNIQUE KEY uq_meal_plan_food (meal_plan_id, food_item_id),
  CONSTRAINT fk_meal_plan_items_plan
    FOREIGN KEY (meal_plan_id) REFERENCES meal_plans (meal_plan_id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_meal_plan_items_food
    FOREIGN KEY (food_item_id) REFERENCES food_items (food_item_id)
    ON DELETE RESTRICT ON UPDATE CASCADE
);

-- Shopping lists/cart containers. A user may have more than one named list
CREATE TABLE IF NOT EXISTS shopping_lists (
  shopping_list_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  name VARCHAR(100) NOT NULL DEFAULT 'Shopping List',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (shopping_list_id),
  KEY idx_shopping_lists_user (user_id),
  CONSTRAINT fk_shopping_lists_user
    FOREIGN KEY (user_id) REFERENCES users (user_id)
    ON DELETE CASCADE ON UPDATE CASCADE
);

-- may be added directly from search rather than through a meal plan.
-- be added directly from search rather than through a meal plan
CREATE TABLE IF NOT EXISTS shopping_list_items (
  shopping_list_item_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  shopping_list_id BIGINT UNSIGNED NOT NULL,
  food_item_id BIGINT UNSIGNED NOT NULL,
  meal_plan_id BIGINT UNSIGNED NULL,
  quantity DECIMAL(10,2) NOT NULL DEFAULT 1.00,
  checked BOOLEAN NOT NULL DEFAULT FALSE,
  added_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (shopping_list_item_id),
  KEY idx_list_items_list (shopping_list_id),
  CONSTRAINT fk_list_items_list
    FOREIGN KEY (shopping_list_id) REFERENCES shopping_lists (shopping_list_id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_list_items_food
    FOREIGN KEY (food_item_id) REFERENCES food_items (food_item_id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_list_items_meal_plan
    FOREIGN KEY (meal_plan_id) REFERENCES meal_plans (meal_plan_id)
    ON DELETE SET NULL ON UPDATE CASCADE
);

-- Starter allergen choices for the registration/profile form.
INSERT INTO allergens (name, icon) VALUES
('Almond', 'almond.png'),
('Apple', 'apple.png'),
('Avocado', 'avocado.png'),
('Banana', 'banana.png'),
('Beef', 'beef.png'),
('Beer', 'beer.png'),
('Beetroot', 'beetroot.png'),
('Blueberry', 'blueberry.png'),
('Caffeine', 'caffeine.png'),
('Cashew', 'cashew.png'),
('Carrot', 'carrot.png'),
('Cat', 'cat.png'),
('Celery', 'celery.png'),
('Cherry', 'cherry.png'),
('Chestnut', 'chestnut.png'),
('Chicken', 'chicken.png'),
('Chickpea', 'chickpea.png'),
('Cilantro', 'cilantro.png'),
('Citrus', 'citrus.png'),
('Chocolate', 'chocolate.png'),
('Cranberry', 'cranberry.png'),
('Cockroach', 'cockroach.png'),
('Coconut', 'coconut.png'),
('Corn', 'corn.png'),
('Cricket', 'cricket.png'),
('Cucumber', 'cucumber.png'),
('Dental Related', 'dental_related.png'),
('Dog', 'dog.png'),
('Drug', 'drug.png'),
('Dust Mite', 'dust_mite.png'),
('Egg', 'egg.png'),
('Eggplant', 'eggplant.png'),
('Fennel', 'fennel.png'),
('Fish', 'fish.png'),
('Food Coloring', 'food_colouring.png'),
('Fruit', 'fruit.png'),
('Garlic', 'garlic.png'),
('Gelatin', 'gelatin.png'),
('Grass', 'grass.png'),
('Gluten', 'gluten.png'),
('Hazelnut', 'hazelnut.png'),
('Honey', 'honey.png'),
('Horse', 'horse.png'),
('Kiwi', 'kiwi.png'),
('Latex', 'latex.png'),
('Lavender', 'lavender.png'),
('Leather', 'leather.png'),
('Lentil', 'lentil.png'),
('Lipid transfer protein', 'ltp.png'),
('Lychee', 'lychee.png'),
('Makeup', 'makeup.png'),
('Mango', 'mango.png'),
('Marijuana', 'marijuana.png'),
('Melon', 'melon.png'),
('Metal', 'metal.png'),
('Milk', 'milk.png'),
('Mold', 'mold.png'),
('Mosquito', 'mosquito.png'),
('Monosodium glutamate', 'msg.png'),
('Mushroom', 'mushroom.png'),
('Mustard', 'mustard.png'),
('Nickel', 'nickel.png'),
('Oat', 'oat.png'),
('Onion', 'onion.png'),
('Palm Tree', 'palm_tree.png'),
('Papaya', 'papaya.png'),
('Peach', 'peach.png'),
('Peanut', 'peanut.png'),
('Pear', 'pear.png'),
('Pesticide', 'pesticide.png'),
('Pistachio', 'pistachio.png'),
('Pumpkin', 'pumpkin.png'),
('Pineapple', 'pineapple.png'),
('Poison Ivy', 'poison_ivy.png'),
('Pollen', 'pollen.png'),
('Pork', 'pork.png'),
('Potato', 'potato.png'),
('Quinoa', 'quinoa.png'),
('Ragweed', 'ragweed.png'),
('Rice', 'rice.png'),
('Rodent', 'rodent.png'),
('Salmon', 'salmon.png'),
('Seed', 'seed.png'),
('Sesame', 'sesame.png'),
('Shellfish', 'shellfish.png'),
('Soy', 'soy.png'),
('Spice', 'spice.png'),
('Strawberry', 'strawberry.png'),
('Stinging Insects', 'stinging_insects.png'),
('Sulfite', 'sulfite.png'),
('Sunflower Seeds', 'sunflower_seed.png'),
('Sunscreen', 'sunscreen.png'),
('Tree', 'tree.png'),
('Tree Nut', 'tree_nut.png'),
('Tuna', 'tuna.png'),
('Turkey', 'turkey.png'),
('Tomato', 'tomato.png'),
('Vaccine', 'vaccine.png'),
('Walnut', 'walnut.png'),
('Watermelon', 'watermelon.png'),
('Wheat', 'wheat.png'),
('Wine', 'wine.png'),
('Yeast', 'yeast.png'),
('Zucchini', 'zucchini.png');