-- Fix: Add missing rejection_reason column to posts table
alter table public.posts add column if not exists rejection_reason text;
