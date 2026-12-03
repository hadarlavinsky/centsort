// Edge Function: saves a new expense, then asks OpenAI to sort it into a category.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import OpenAI from "npm:openai";
import { SUPABASE_PUBLISHABLE_KEY } from "../_shared/supabaseKeys.ts";
import {
  CATEGORIES,
  CATEGORY_HINTS,
  chooseCategory,
} from "../_shared/categories.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY");

// The OpenAI model that chooses the categories.
const OPENAI_MODEL = "gpt-4o-mini";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  try {
    const { amount, store, expense_date, note } = await req.json();

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("No authorization header");

    // A Supabase client that acts as the signed-in user, so Row Level
    // Security and the monthly limit trigger apply.
    const supabaseClient = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      global: { headers: { Authorization: authHeader } },
    });

    const {
      data: { user },
    } = await supabaseClient.auth.getUser();
    if (!user) throw new Error("No user found");

    // 1. Save the expense. The database checks the amount, the store and the
    //    free plan's monthly limit, and refuses the insert if one is wrong.
    const { data: expense, error } = await supabaseClient
      .from("expenses")
      .insert({
        amount,
        store: typeof store === "string" ? store.trim() : store,
        expense_date: expense_date || undefined,
        note: note || null,
        user_id: user.id,
      })
      .select()
      .single();

    if (error) throw error;

    // 2. Ask OpenAI for the category. If OpenAI fails, keep the expense and
    //    file it under "other"; the user can change it later.
    let category = "other";
    try {
      const openai = new OpenAI({ apiKey: OPENAI_API_KEY });
      const categoryList = CATEGORIES.map(
        (c) => `- ${c}: ${CATEGORY_HINTS[c]}`
      ).join("\n");

      const prompt = `You sort expenses into categories for a personal expense tracker.

Store: "${expense.store}"
Amount: $${expense.amount}
Note: "${expense.note ?? ""}"

Categories:
${categoryList}

Reply with exactly one category name from the list, in lowercase, and nothing else.`;

      const completion = await openai.chat.completions.create({
        messages: [{ role: "user", content: prompt }],
        model: OPENAI_MODEL,
        temperature: 0,
        max_tokens: 5,
      });

      const reply = completion.choices[0].message.content;
      category = chooseCategory(reply);
      console.log(`✨ AI reply "${reply}", category saved: ${category}`);
    } catch (aiError) {
      console.error("OpenAI error, using 'other':", aiError);
    }

    // 3. Save the category on the expense.
    const { data: updated, error: updateError } = await supabaseClient
      .from("expenses")
      .update({ category })
      .eq("expense_id", expense.expense_id)
      .select()
      .single();

    if (updateError) throw updateError;
    return jsonResponse(updated);
  } catch (error) {
    // Errors from Supabase are not always Error objects, but have a message.
    const message = (error as { message?: string })?.message ?? String(error);
    console.error("Error in create-expense-with-ai:", message);
    return jsonResponse({ error: message }, 400);
  }
});
