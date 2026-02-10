THE SQL QUERY:
-- 1. Create 'users' table
CREATE TABLE IF NOT EXISTS `users` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `username` varchar(50) NOT NULL,
  `google_id` varchar(255) DEFAULT NULL,
  `email` varchar(255) DEFAULT NULL,
  `points` int(11) DEFAULT 500,
  `active_skin_id` int(11) DEFAULT 1,
  `is_guest` tinyint(1) DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `last_reward_claim` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `google_id` (`google_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 2. Create 'skins' table
CREATE TABLE IF NOT EXISTS `skins` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(50) NOT NULL,
  `cost` int(11) NOT NULL,
  `asset_x_url` varchar(255) DEFAULT NULL,
  `asset_o_url` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 3. Create 'game_history' table
CREATE TABLE IF NOT EXISTS `game_history` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `room_code` varchar(10) DEFAULT NULL,
  `player_1_id` int(11) DEFAULT NULL,
  `player_2_id` int(11) DEFAULT NULL,
  `winner_id` int(11) DEFAULT NULL,
  `bet_amount` int(11) DEFAULT 0,
  `grid_size` int(11) DEFAULT 3,
  `played_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 4. Create 'user_inventory' table
CREATE TABLE IF NOT EXISTS `user_inventory` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `user_id` int(11) NOT NULL,
  `skin_id` int(11) NOT NULL,
  `purchased_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `user_id` (`user_id`),
  KEY `skin_id` (`skin_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
