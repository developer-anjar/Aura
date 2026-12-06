import "dotenv/config";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

async function testSupabase() {
  try {
    console.log("Connecting to Supabase...");

    const { data, error } = await supabase
      .from("tasks")
      .select("*")
      .limit(1);

    if (error) {
      console.error("Supabase query failed:", error.message);
      return;
    }

    console.log("SUPABASE CONNECTED SUCCESSFULLY!");
    console.log("Database response:", data);

  } catch (error) {
    console.error("Connection failed:", error.message);
  }
}

testSupabase();