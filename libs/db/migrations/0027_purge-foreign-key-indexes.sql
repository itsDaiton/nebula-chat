CREATE INDEX "msg_run_idx" ON "messages" USING btree ("run_id") WHERE "messages"."run_id" is not null;--> statement-breakpoint
CREATE INDEX "model_calls_run_idx" ON "model_calls" USING btree ("run_id") WHERE "model_calls"."run_id" is not null;--> statement-breakpoint
CREATE INDEX "model_calls_step_idx" ON "model_calls" USING btree ("step_id") WHERE "model_calls"."step_id" is not null;--> statement-breakpoint
CREATE INDEX "runs_message_idx" ON "runs" USING btree ("message_id");--> statement-breakpoint
CREATE INDEX "steps_parent_idx" ON "steps" USING btree ("parent_step_id") WHERE "steps"."parent_step_id" is not null;