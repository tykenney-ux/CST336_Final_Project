ALTER TABLE search_history
  MODIFY COLUMN user_id BIGINT UNSIGNED NULL,
  MODIFY COLUMN food_item_id BIGINT UNSIGNED NULL,
  ADD COLUMN search_name VARCHAR(255) NULL AFTER food_item_id;

ALTER TABLE meal_plan_items
  DROP COLUMN quantity,
  DROP COLUMN notes;
