CREATE TABLE `rounds` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`name_key` text NOT NULL,
	`seed` integer NOT NULL,
	`started` integer NOT NULL,
	`last_at` integer NOT NULL,
	`score` integer NOT NULL,
	`level` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `rounds_finish` ON `rounds` (`started`);--> statement-breakpoint
CREATE INDEX `rounds_personal` ON `rounds` (`name_key`,`score`);