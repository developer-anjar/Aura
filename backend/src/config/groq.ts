import Groq from 'groq-sdk';
import { getEnv } from './env.js';

let groqClient: Groq | undefined;

export function getGroqClient(): Groq {
  if (!groqClient) groqClient = new Groq({ apiKey: getEnv().GROQ_API_KEY });
  return groqClient;
}
