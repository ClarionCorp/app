CREATE TABLE `queueDodges` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`version` integer,
	`queue` text,
	`createdAt` integer NOT NULL
);
