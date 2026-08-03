import { relations, sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const readingStatus = pgEnum("reading_status", ["want_to_read", "reading", "read", "paused", "dnf"]);
export const progressUnit = pgEnum("progress_unit", ["pages", "percent"]);
export const userRole = pgEnum("user_role", ["admin", "member"]);
export const invitationKind = pgEnum("invitation_kind", ["signup", "password_reset"]);

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
};

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").default(false).notNull(),
  image: text("image"),
  role: userRole("role").default("member").notNull(),
  ...timestamps,
});

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  token: text("token").notNull().unique(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  ...timestamps,
}, (table) => [index("session_user_idx").on(table.userId)]);

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
  scope: text("scope"),
  password: text("password"),
  ...timestamps,
}, (table) => [index("account_user_idx").on(table.userId)]);

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  ...timestamps,
}, (table) => [index("verification_identifier_idx").on(table.identifier)]);

export const authors = pgTable("authors", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  normalizedName: text("normalized_name").notNull(),
  ...timestamps,
}, (table) => [uniqueIndex("author_name_unique").on(table.normalizedName)]);

export const genres = pgTable("genres", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  normalizedName: text("normalized_name").notNull(),
}, (table) => [uniqueIndex("genre_name_unique").on(table.normalizedName)]);

export const books = pgTable("books", {
  id: uuid("id").defaultRandom().primaryKey(),
  title: text("title").notNull(),
  subtitle: text("subtitle"),
  isbn10: text("isbn_10"),
  isbn13: text("isbn_13"),
  publisher: text("publisher"),
  publishedDate: date("published_date"),
  pageCount: integer("page_count"),
  description: text("description"),
  language: text("language"),
  coverPath: text("cover_path"),
  metadataSource: text("metadata_source"),
  sourceId: text("source_id"),
  rawMetadata: jsonb("raw_metadata"),
  ...timestamps,
}, (table) => [
  uniqueIndex("book_isbn10_unique").on(table.isbn10).where(sql`${table.isbn10} is not null`),
  uniqueIndex("book_isbn13_unique").on(table.isbn13).where(sql`${table.isbn13} is not null`),
  check("book_page_count_positive", sql`${table.pageCount} is null or ${table.pageCount} > 0`),
]);

export const bookAuthors = pgTable("book_authors", {
  bookId: uuid("book_id").notNull().references(() => books.id, { onDelete: "cascade" }),
  authorId: uuid("author_id").notNull().references(() => authors.id, { onDelete: "cascade" }),
  position: integer("position").default(0).notNull(),
}, (table) => [primaryKey({ columns: [table.bookId, table.authorId] })]);

export const bookGenres = pgTable("book_genres", {
  bookId: uuid("book_id").notNull().references(() => books.id, { onDelete: "cascade" }),
  genreId: uuid("genre_id").notNull().references(() => genres.id, { onDelete: "cascade" }),
}, (table) => [primaryKey({ columns: [table.bookId, table.genreId] })]);

export const userBooks = pgTable("user_books", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  bookId: uuid("book_id").notNull().references(() => books.id, { onDelete: "cascade" }),
  status: readingStatus("status").default("want_to_read").notNull(),
  rating: integer("rating"),
  review: text("review"),
  startedAt: date("started_at"),
  finishedAt: date("finished_at"),
  ...timestamps,
}, (table) => [
  uniqueIndex("user_book_unique").on(table.userId, table.bookId),
  index("user_book_owner_status_idx").on(table.userId, table.status),
  check("rating_half_star_range", sql`${table.rating} is null or ${table.rating} between 1 and 10`),
]);

export const progressLogs = pgTable("progress_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  userBookId: uuid("user_book_id").notNull().references(() => userBooks.id, { onDelete: "cascade" }),
  value: integer("value").notNull(),
  unit: progressUnit("unit").notNull(),
  note: text("note"),
  loggedAt: timestamp("logged_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [index("progress_owner_book_idx").on(table.userId, table.userBookId), check("progress_nonnegative", sql`${table.value} >= 0`)]);

export const lists = pgTable("lists", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  description: text("description"),
  ...timestamps,
}, (table) => [uniqueIndex("list_owner_name_unique").on(table.userId, table.name)]);

export const listEntries = pgTable("list_entries", {
  listId: uuid("list_id").notNull().references(() => lists.id, { onDelete: "cascade" }),
  userBookId: uuid("user_book_id").notNull().references(() => userBooks.id, { onDelete: "cascade" }),
  position: integer("position").default(0).notNull(),
  addedAt: timestamp("added_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [primaryKey({ columns: [table.listId, table.userBookId] })]);

export const readingGoals = pgTable("reading_goals", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  year: integer("year").notNull(),
  targetBooks: integer("target_books").notNull(),
  ...timestamps,
}, (table) => [uniqueIndex("goal_owner_year_unique").on(table.userId, table.year), check("goal_positive", sql`${table.targetBooks} > 0`)]);

export const invitations = pgTable("invitations", {
  id: uuid("id").defaultRandom().primaryKey(),
  tokenHash: text("token_hash").notNull().unique(),
  email: text("email").notNull(),
  kind: invitationKind("kind").default("signup").notNull(),
  createdBy: text("created_by").notNull().references(() => user.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  usedAt: timestamp("used_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [index("invitation_email_idx").on(table.email)]);

export const achievementAwards = pgTable("achievement_awards", {
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  key: text("key").notNull(),
  awardedAt: timestamp("awarded_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [primaryKey({ columns: [table.userId, table.key] })]);

export const userBookRelations = relations(userBooks, ({ one, many }) => ({
  book: one(books, { fields: [userBooks.bookId], references: [books.id] }),
  progress: many(progressLogs),
  entries: many(listEntries),
}));

export const bookRelations = relations(books, ({ many }) => ({ authors: many(bookAuthors), genres: many(bookGenres), owners: many(userBooks) }));
export const authorRelations = relations(authors, ({ many }) => ({ books: many(bookAuthors) }));
export const genreRelations = relations(genres, ({ many }) => ({ books: many(bookGenres) }));
export const listRelations = relations(lists, ({ many }) => ({ entries: many(listEntries) }));
export const progressRelations = relations(progressLogs, ({ one }) => ({ userBook: one(userBooks, { fields: [progressLogs.userBookId], references: [userBooks.id] }) }));

export const authSchema = { user, session, account, verification };
