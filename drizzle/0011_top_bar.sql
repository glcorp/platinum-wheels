CREATE TABLE "top_bar" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"enabled" boolean DEFAULT false NOT NULL,
	"text" text DEFAULT '' NOT NULL,
	"link" text,
	"color" text DEFAULT 'winter' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "top_bar_single_row" CHECK ("top_bar"."id" = 1),
	CONSTRAINT "top_bar_text_length" CHECK (char_length("top_bar"."text") <= 90),
	CONSTRAINT "top_bar_link_length" CHECK ("top_bar"."link" is null or char_length("top_bar"."link") <= 300),
	CONSTRAINT "top_bar_color" CHECK ("top_bar"."color" in ('winter', 'lime', 'white', 'dark'))
);
