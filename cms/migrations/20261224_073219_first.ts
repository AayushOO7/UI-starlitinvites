import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_orders_status" AS ENUM('pending_payment', 'awaiting_verification', 'rejected', 'expired', 'paid', 'rendering', 'render_failed', 'delivered', 'refunded');
  CREATE TYPE "public"."enum_orders_product" AS ENUM('complete', 'live', 'image', 'reel');
  CREATE TYPE "public"."enum_replies_answer" AS ENUM('yes', 'maybe', 'no');
  CREATE TYPE "public"."enum_designs_styles" AS ENUM('elegant', 'modern', 'floral', 'playful', 'foil');
  CREATE TYPE "public"."enum_designs_palettes" AS ENUM('midnight-foil', 'blush-gold', 'sage-cream', 'lavender-pearl', 'ivory-gold', 'sky-pearl', 'sunshine', 'noche');
  CREATE TYPE "public"."enum_designs_season_from" AS ENUM('1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12');
  CREATE TYPE "public"."enum_designs_season_until" AS ENUM('1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12');
  CREATE TYPE "public"."enum__designs_v_version_styles" AS ENUM('elegant', 'modern', 'floral', 'playful', 'foil');
  CREATE TYPE "public"."enum__designs_v_version_palettes" AS ENUM('midnight-foil', 'blush-gold', 'sage-cream', 'lavender-pearl', 'ivory-gold', 'sky-pearl', 'sunshine', 'noche');
  CREATE TYPE "public"."enum__designs_v_version_season_from" AS ENUM('1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12');
  CREATE TYPE "public"."enum__designs_v_version_season_until" AS ENUM('1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12');
  CREATE TYPE "public"."enum_occasions_season_from" AS ENUM('1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12');
  CREATE TYPE "public"."enum_occasions_season_until" AS ENUM('1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12');
  CREATE TYPE "public"."enum__occasions_v_version_season_from" AS ENUM('1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12');
  CREATE TYPE "public"."enum__occasions_v_version_season_until" AS ENUM('1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12');
  CREATE TYPE "public"."enum_staff_role" AS ENUM('owner', 'admin');
  CREATE TABLE "orders" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"code" varchar NOT NULL,
  	"token" varchar NOT NULL,
  	"status" "enum_orders_status" DEFAULT 'pending_payment' NOT NULL,
  	"design_id" integer NOT NULL,
  	"product" "enum_orders_product" NOT NULL,
  	"rsvp_plus" boolean DEFAULT false,
  	"total" numeric NOT NULL,
  	"prices" jsonb NOT NULL,
  	"customer_name" varchar NOT NULL,
  	"mobile" varchar NOT NULL,
  	"email" varchar,
  	"details" jsonb NOT NULL,
  	"gcash_reference" varchar,
  	"amount_received" numeric,
  	"reject_reason" varchar,
  	"paid_tap_at" timestamp(3) with time zone,
  	"paid_at" timestamp(3) with time zone,
  	"delivered_at" timestamp(3) with time zone,
  	"fixes_used" numeric DEFAULT 0,
  	"came_from" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "invitations" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"slug" varchar NOT NULL,
  	"order_id" integer NOT NULL,
  	"details" jsonb NOT NULL,
  	"published" boolean DEFAULT false,
  	"password" varchar,
  	"rsvp_open" boolean DEFAULT true,
  	"rsvp_by" timestamp(3) with time zone,
  	"archive_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "replies" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"invitation_id" integer NOT NULL,
  	"name" varchar NOT NULL,
  	"answer" "enum_replies_answer" NOT NULL,
  	"grown_ups" numeric NOT NULL,
  	"kids" numeric DEFAULT 0,
  	"message" varchar,
  	"consent_at" timestamp(3) with time zone NOT NULL,
  	"added_by_host" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "designs_styles" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_designs_styles",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "designs_palettes" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_designs_palettes",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "designs_lists" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"key" varchar,
  	"label" varchar,
  	"hint" varchar
  );
  
  CREATE TABLE "designs" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"slug" varchar NOT NULL,
  	"occasion" varchar NOT NULL,
  	"visible" boolean DEFAULT true,
  	"season_from" "enum_designs_season_from",
  	"season_until" "enum_designs_season_until",
  	"order" numeric DEFAULT 100 NOT NULL,
  	"featured" boolean,
  	"is_new" boolean,
  	"foil" boolean,
  	"name" varchar NOT NULL,
  	"kind" varchar NOT NULL,
  	"mood" varchar NOT NULL,
  	"description" varchar NOT NULL,
  	"wording_title" varchar NOT NULL,
  	"wording_kicker" varchar NOT NULL,
  	"wording_card_line" varchar NOT NULL,
  	"wording_past_line" varchar NOT NULL,
  	"wording_gallery_eyebrow" varchar NOT NULL,
  	"wording_lists_heading_eyebrow" varchar,
  	"wording_lists_heading_title" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_designs_v_version_styles" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__designs_v_version_styles",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "_designs_v_version_palettes" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__designs_v_version_palettes",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "_designs_v_version_lists" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar,
  	"label" varchar,
  	"hint" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_designs_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_slug" varchar NOT NULL,
  	"version_occasion" varchar NOT NULL,
  	"version_visible" boolean DEFAULT true,
  	"version_season_from" "enum__designs_v_version_season_from",
  	"version_season_until" "enum__designs_v_version_season_until",
  	"version_order" numeric DEFAULT 100 NOT NULL,
  	"version_featured" boolean,
  	"version_is_new" boolean,
  	"version_foil" boolean,
  	"version_name" varchar NOT NULL,
  	"version_kind" varchar NOT NULL,
  	"version_mood" varchar NOT NULL,
  	"version_description" varchar NOT NULL,
  	"version_wording_title" varchar NOT NULL,
  	"version_wording_kicker" varchar NOT NULL,
  	"version_wording_card_line" varchar NOT NULL,
  	"version_wording_past_line" varchar NOT NULL,
  	"version_wording_gallery_eyebrow" varchar NOT NULL,
  	"version_wording_lists_heading_eyebrow" varchar,
  	"version_wording_lists_heading_title" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "occasions" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"slug" varchar NOT NULL,
  	"visible" boolean DEFAULT true,
  	"season_from" "enum_occasions_season_from",
  	"season_until" "enum_occasions_season_until",
  	"order" numeric DEFAULT 100 NOT NULL,
  	"name" varchar NOT NULL,
  	"local" varchar NOT NULL,
  	"note" varchar NOT NULL,
  	"picture_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "occasions_texts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"text" varchar
  );
  
  CREATE TABLE "_occasions_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_slug" varchar NOT NULL,
  	"version_visible" boolean DEFAULT true,
  	"version_season_from" "enum__occasions_v_version_season_from",
  	"version_season_until" "enum__occasions_v_version_season_until",
  	"version_order" numeric DEFAULT 100 NOT NULL,
  	"version_name" varchar NOT NULL,
  	"version_local" varchar NOT NULL,
  	"version_note" varchar NOT NULL,
  	"version_picture_id" integer,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_occasions_v_texts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"text" varchar
  );
  
  CREATE TABLE "pictures" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"alt" varchar NOT NULL,
  	"prefix" varchar DEFAULT '',
  	"_objectkey" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric,
  	"focal_x" numeric,
  	"focal_y" numeric
  );
  
  CREATE TABLE "staff_sessions" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"created_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone NOT NULL
  );
  
  CREATE TABLE "staff" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"role" "enum_staff_role" DEFAULT 'admin' NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"email" varchar NOT NULL,
  	"reset_password_token" varchar,
  	"reset_password_expiration" timestamp(3) with time zone,
  	"salt" varchar,
  	"hash" varchar,
  	"reset_password_requested_at" timestamp(3) with time zone,
  	"login_attempts" numeric DEFAULT 0,
  	"lock_until" timestamp(3) with time zone
  );
  
  CREATE TABLE "changes" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"who" varchar NOT NULL,
  	"what" varchar NOT NULL,
  	"where" varchar NOT NULL,
  	"details" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "login_checks" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"person_id" integer NOT NULL,
  	"secret" varchar NOT NULL,
  	"confirmed" boolean DEFAULT false,
  	"sessions" jsonb,
  	"last_step" numeric DEFAULT 0,
  	"tries" numeric DEFAULT 0,
  	"last_try" timestamp(3) with time zone
  );
  
  CREATE TABLE "payload_kv" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar NOT NULL,
  	"data" jsonb NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"global_slug" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"orders_id" integer,
  	"invitations_id" integer,
  	"replies_id" integer,
  	"designs_id" integer,
  	"occasions_id" integer,
  	"pictures_id" integer,
  	"staff_id" integer,
  	"changes_id" integer,
  	"login_checks_id" integer
  );
  
  CREATE TABLE "payload_preferences" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar,
  	"value" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_preferences_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"staff_id" integer
  );
  
  CREATE TABLE "payload_migrations" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"batch" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "prices" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"complete" numeric NOT NULL,
  	"live" numeric NOT NULL,
  	"image" numeric NOT NULL,
  	"reel" numeric NOT NULL,
  	"rsvp_plus" numeric NOT NULL,
  	"rsvp_plus_later" numeric NOT NULL,
  	"custom_from" numeric NOT NULL,
  	"rerender" numeric NOT NULL,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "_prices_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_complete" numeric NOT NULL,
  	"version_live" numeric NOT NULL,
  	"version_image" numeric NOT NULL,
  	"version_reel" numeric NOT NULL,
  	"version_rsvp_plus" numeric NOT NULL,
  	"version_rsvp_plus_later" numeric NOT NULL,
  	"version_custom_from" numeric NOT NULL,
  	"version_rerender" numeric NOT NULL,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "orders" ADD CONSTRAINT "orders_design_id_designs_id_fk" FOREIGN KEY ("design_id") REFERENCES "public"."designs"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "invitations" ADD CONSTRAINT "invitations_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "replies" ADD CONSTRAINT "replies_invitation_id_invitations_id_fk" FOREIGN KEY ("invitation_id") REFERENCES "public"."invitations"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "designs_styles" ADD CONSTRAINT "designs_styles_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."designs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "designs_palettes" ADD CONSTRAINT "designs_palettes_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."designs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "designs_lists" ADD CONSTRAINT "designs_lists_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."designs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_designs_v_version_styles" ADD CONSTRAINT "_designs_v_version_styles_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_designs_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_designs_v_version_palettes" ADD CONSTRAINT "_designs_v_version_palettes_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_designs_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_designs_v_version_lists" ADD CONSTRAINT "_designs_v_version_lists_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_designs_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_designs_v" ADD CONSTRAINT "_designs_v_parent_id_designs_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."designs"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "occasions" ADD CONSTRAINT "occasions_picture_id_pictures_id_fk" FOREIGN KEY ("picture_id") REFERENCES "public"."pictures"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "occasions_texts" ADD CONSTRAINT "occasions_texts_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."occasions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_occasions_v" ADD CONSTRAINT "_occasions_v_parent_id_occasions_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."occasions"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_occasions_v" ADD CONSTRAINT "_occasions_v_version_picture_id_pictures_id_fk" FOREIGN KEY ("version_picture_id") REFERENCES "public"."pictures"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_occasions_v_texts" ADD CONSTRAINT "_occasions_v_texts_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_occasions_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "staff_sessions" ADD CONSTRAINT "staff_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."staff"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "login_checks" ADD CONSTRAINT "login_checks_person_id_staff_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."staff"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_locked_documents"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_orders_fk" FOREIGN KEY ("orders_id") REFERENCES "public"."orders"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_invitations_fk" FOREIGN KEY ("invitations_id") REFERENCES "public"."invitations"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_replies_fk" FOREIGN KEY ("replies_id") REFERENCES "public"."replies"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_designs_fk" FOREIGN KEY ("designs_id") REFERENCES "public"."designs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_occasions_fk" FOREIGN KEY ("occasions_id") REFERENCES "public"."occasions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_pictures_fk" FOREIGN KEY ("pictures_id") REFERENCES "public"."pictures"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_staff_fk" FOREIGN KEY ("staff_id") REFERENCES "public"."staff"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_changes_fk" FOREIGN KEY ("changes_id") REFERENCES "public"."changes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_login_checks_fk" FOREIGN KEY ("login_checks_id") REFERENCES "public"."login_checks"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_preferences"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_staff_fk" FOREIGN KEY ("staff_id") REFERENCES "public"."staff"("id") ON DELETE cascade ON UPDATE no action;
  CREATE UNIQUE INDEX "orders_code_idx" ON "orders" USING btree ("code");
  CREATE UNIQUE INDEX "orders_token_idx" ON "orders" USING btree ("token");
  CREATE INDEX "orders_status_idx" ON "orders" USING btree ("status");
  CREATE INDEX "orders_design_idx" ON "orders" USING btree ("design_id");
  CREATE INDEX "orders_customer_name_idx" ON "orders" USING btree ("customer_name");
  CREATE INDEX "orders_mobile_idx" ON "orders" USING btree ("mobile");
  CREATE UNIQUE INDEX "orders_gcash_reference_idx" ON "orders" USING btree ("gcash_reference");
  CREATE INDEX "orders_updated_at_idx" ON "orders" USING btree ("updated_at");
  CREATE INDEX "orders_created_at_idx" ON "orders" USING btree ("created_at");
  CREATE UNIQUE INDEX "invitations_slug_idx" ON "invitations" USING btree ("slug");
  CREATE INDEX "invitations_order_idx" ON "invitations" USING btree ("order_id");
  CREATE INDEX "invitations_updated_at_idx" ON "invitations" USING btree ("updated_at");
  CREATE INDEX "invitations_created_at_idx" ON "invitations" USING btree ("created_at");
  CREATE INDEX "replies_invitation_idx" ON "replies" USING btree ("invitation_id");
  CREATE INDEX "replies_updated_at_idx" ON "replies" USING btree ("updated_at");
  CREATE INDEX "replies_created_at_idx" ON "replies" USING btree ("created_at");
  CREATE INDEX "designs_styles_order_idx" ON "designs_styles" USING btree ("order");
  CREATE INDEX "designs_styles_parent_idx" ON "designs_styles" USING btree ("parent_id");
  CREATE INDEX "designs_palettes_order_idx" ON "designs_palettes" USING btree ("order");
  CREATE INDEX "designs_palettes_parent_idx" ON "designs_palettes" USING btree ("parent_id");
  CREATE INDEX "designs_lists_order_idx" ON "designs_lists" USING btree ("_order");
  CREATE INDEX "designs_lists_parent_id_idx" ON "designs_lists" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "designs_slug_idx" ON "designs" USING btree ("slug");
  CREATE INDEX "designs_updated_at_idx" ON "designs" USING btree ("updated_at");
  CREATE INDEX "designs_created_at_idx" ON "designs" USING btree ("created_at");
  CREATE INDEX "_designs_v_version_styles_order_idx" ON "_designs_v_version_styles" USING btree ("order");
  CREATE INDEX "_designs_v_version_styles_parent_idx" ON "_designs_v_version_styles" USING btree ("parent_id");
  CREATE INDEX "_designs_v_version_palettes_order_idx" ON "_designs_v_version_palettes" USING btree ("order");
  CREATE INDEX "_designs_v_version_palettes_parent_idx" ON "_designs_v_version_palettes" USING btree ("parent_id");
  CREATE INDEX "_designs_v_version_lists_order_idx" ON "_designs_v_version_lists" USING btree ("_order");
  CREATE INDEX "_designs_v_version_lists_parent_id_idx" ON "_designs_v_version_lists" USING btree ("_parent_id");
  CREATE INDEX "_designs_v_parent_idx" ON "_designs_v" USING btree ("parent_id");
  CREATE INDEX "_designs_v_version_version_slug_idx" ON "_designs_v" USING btree ("version_slug");
  CREATE INDEX "_designs_v_version_version_updated_at_idx" ON "_designs_v" USING btree ("version_updated_at");
  CREATE INDEX "_designs_v_version_version_created_at_idx" ON "_designs_v" USING btree ("version_created_at");
  CREATE INDEX "_designs_v_created_at_idx" ON "_designs_v" USING btree ("created_at");
  CREATE INDEX "_designs_v_updated_at_idx" ON "_designs_v" USING btree ("updated_at");
  CREATE UNIQUE INDEX "occasions_slug_idx" ON "occasions" USING btree ("slug");
  CREATE INDEX "occasions_picture_idx" ON "occasions" USING btree ("picture_id");
  CREATE INDEX "occasions_updated_at_idx" ON "occasions" USING btree ("updated_at");
  CREATE INDEX "occasions_created_at_idx" ON "occasions" USING btree ("created_at");
  CREATE INDEX "occasions_texts_order_parent" ON "occasions_texts" USING btree ("order","parent_id");
  CREATE INDEX "_occasions_v_parent_idx" ON "_occasions_v" USING btree ("parent_id");
  CREATE INDEX "_occasions_v_version_version_slug_idx" ON "_occasions_v" USING btree ("version_slug");
  CREATE INDEX "_occasions_v_version_version_picture_idx" ON "_occasions_v" USING btree ("version_picture_id");
  CREATE INDEX "_occasions_v_version_version_updated_at_idx" ON "_occasions_v" USING btree ("version_updated_at");
  CREATE INDEX "_occasions_v_version_version_created_at_idx" ON "_occasions_v" USING btree ("version_created_at");
  CREATE INDEX "_occasions_v_created_at_idx" ON "_occasions_v" USING btree ("created_at");
  CREATE INDEX "_occasions_v_updated_at_idx" ON "_occasions_v" USING btree ("updated_at");
  CREATE INDEX "_occasions_v_texts_order_parent" ON "_occasions_v_texts" USING btree ("order","parent_id");
  CREATE INDEX "pictures_updated_at_idx" ON "pictures" USING btree ("updated_at");
  CREATE INDEX "pictures_created_at_idx" ON "pictures" USING btree ("created_at");
  CREATE UNIQUE INDEX "pictures_filename_idx" ON "pictures" USING btree ("filename");
  CREATE INDEX "staff_sessions_order_idx" ON "staff_sessions" USING btree ("_order");
  CREATE INDEX "staff_sessions_parent_id_idx" ON "staff_sessions" USING btree ("_parent_id");
  CREATE INDEX "staff_updated_at_idx" ON "staff" USING btree ("updated_at");
  CREATE INDEX "staff_created_at_idx" ON "staff" USING btree ("created_at");
  CREATE UNIQUE INDEX "staff_email_idx" ON "staff" USING btree ("email");
  CREATE INDEX "changes_who_idx" ON "changes" USING btree ("who");
  CREATE INDEX "changes_where_idx" ON "changes" USING btree ("where");
  CREATE INDEX "changes_updated_at_idx" ON "changes" USING btree ("updated_at");
  CREATE INDEX "changes_created_at_idx" ON "changes" USING btree ("created_at");
  CREATE UNIQUE INDEX "login_checks_person_idx" ON "login_checks" USING btree ("person_id");
  CREATE UNIQUE INDEX "payload_kv_key_idx" ON "payload_kv" USING btree ("key");
  CREATE INDEX "payload_locked_documents_global_slug_idx" ON "payload_locked_documents" USING btree ("global_slug");
  CREATE INDEX "payload_locked_documents_updated_at_idx" ON "payload_locked_documents" USING btree ("updated_at");
  CREATE INDEX "payload_locked_documents_created_at_idx" ON "payload_locked_documents" USING btree ("created_at");
  CREATE INDEX "payload_locked_documents_rels_order_idx" ON "payload_locked_documents_rels" USING btree ("order");
  CREATE INDEX "payload_locked_documents_rels_parent_idx" ON "payload_locked_documents_rels" USING btree ("parent_id");
  CREATE INDEX "payload_locked_documents_rels_path_idx" ON "payload_locked_documents_rels" USING btree ("path");
  CREATE INDEX "payload_locked_documents_rels_orders_id_idx" ON "payload_locked_documents_rels" USING btree ("orders_id");
  CREATE INDEX "payload_locked_documents_rels_invitations_id_idx" ON "payload_locked_documents_rels" USING btree ("invitations_id");
  CREATE INDEX "payload_locked_documents_rels_replies_id_idx" ON "payload_locked_documents_rels" USING btree ("replies_id");
  CREATE INDEX "payload_locked_documents_rels_designs_id_idx" ON "payload_locked_documents_rels" USING btree ("designs_id");
  CREATE INDEX "payload_locked_documents_rels_occasions_id_idx" ON "payload_locked_documents_rels" USING btree ("occasions_id");
  CREATE INDEX "payload_locked_documents_rels_pictures_id_idx" ON "payload_locked_documents_rels" USING btree ("pictures_id");
  CREATE INDEX "payload_locked_documents_rels_staff_id_idx" ON "payload_locked_documents_rels" USING btree ("staff_id");
  CREATE INDEX "payload_locked_documents_rels_changes_id_idx" ON "payload_locked_documents_rels" USING btree ("changes_id");
  CREATE INDEX "payload_locked_documents_rels_login_checks_id_idx" ON "payload_locked_documents_rels" USING btree ("login_checks_id");
  CREATE INDEX "payload_preferences_key_idx" ON "payload_preferences" USING btree ("key");
  CREATE INDEX "payload_preferences_updated_at_idx" ON "payload_preferences" USING btree ("updated_at");
  CREATE INDEX "payload_preferences_created_at_idx" ON "payload_preferences" USING btree ("created_at");
  CREATE INDEX "payload_preferences_rels_order_idx" ON "payload_preferences_rels" USING btree ("order");
  CREATE INDEX "payload_preferences_rels_parent_idx" ON "payload_preferences_rels" USING btree ("parent_id");
  CREATE INDEX "payload_preferences_rels_path_idx" ON "payload_preferences_rels" USING btree ("path");
  CREATE INDEX "payload_preferences_rels_staff_id_idx" ON "payload_preferences_rels" USING btree ("staff_id");
  CREATE INDEX "payload_migrations_updated_at_idx" ON "payload_migrations" USING btree ("updated_at");
  CREATE INDEX "payload_migrations_created_at_idx" ON "payload_migrations" USING btree ("created_at");
  CREATE INDEX "_prices_v_created_at_idx" ON "_prices_v" USING btree ("created_at");
  CREATE INDEX "_prices_v_updated_at_idx" ON "_prices_v" USING btree ("updated_at");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "orders" CASCADE;
  DROP TABLE "invitations" CASCADE;
  DROP TABLE "replies" CASCADE;
  DROP TABLE "designs_styles" CASCADE;
  DROP TABLE "designs_palettes" CASCADE;
  DROP TABLE "designs_lists" CASCADE;
  DROP TABLE "designs" CASCADE;
  DROP TABLE "_designs_v_version_styles" CASCADE;
  DROP TABLE "_designs_v_version_palettes" CASCADE;
  DROP TABLE "_designs_v_version_lists" CASCADE;
  DROP TABLE "_designs_v" CASCADE;
  DROP TABLE "occasions" CASCADE;
  DROP TABLE "occasions_texts" CASCADE;
  DROP TABLE "_occasions_v" CASCADE;
  DROP TABLE "_occasions_v_texts" CASCADE;
  DROP TABLE "pictures" CASCADE;
  DROP TABLE "staff_sessions" CASCADE;
  DROP TABLE "staff" CASCADE;
  DROP TABLE "changes" CASCADE;
  DROP TABLE "login_checks" CASCADE;
  DROP TABLE "payload_kv" CASCADE;
  DROP TABLE "payload_locked_documents" CASCADE;
  DROP TABLE "payload_locked_documents_rels" CASCADE;
  DROP TABLE "payload_preferences" CASCADE;
  DROP TABLE "payload_preferences_rels" CASCADE;
  DROP TABLE "payload_migrations" CASCADE;
  DROP TABLE "prices" CASCADE;
  DROP TABLE "_prices_v" CASCADE;
  DROP TYPE "public"."enum_orders_status";
  DROP TYPE "public"."enum_orders_product";
  DROP TYPE "public"."enum_replies_answer";
  DROP TYPE "public"."enum_designs_styles";
  DROP TYPE "public"."enum_designs_palettes";
  DROP TYPE "public"."enum_designs_season_from";
  DROP TYPE "public"."enum_designs_season_until";
  DROP TYPE "public"."enum__designs_v_version_styles";
  DROP TYPE "public"."enum__designs_v_version_palettes";
  DROP TYPE "public"."enum__designs_v_version_season_from";
  DROP TYPE "public"."enum__designs_v_version_season_until";
  DROP TYPE "public"."enum_occasions_season_from";
  DROP TYPE "public"."enum_occasions_season_until";
  DROP TYPE "public"."enum__occasions_v_version_season_from";
  DROP TYPE "public"."enum__occasions_v_version_season_until";
  DROP TYPE "public"."enum_staff_role";`)
}
