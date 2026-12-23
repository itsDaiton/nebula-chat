ALTER TABLE "sessions" ALTER COLUMN "model" SET DEFAULT 'gpt-6-luna';--> statement-breakpoint
ALTER TABLE "model_calls" ADD COLUMN "reasoning_tokens" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "model_calls" ADD COLUMN "parameters" jsonb DEFAULT '{}'::jsonb NOT NULL;