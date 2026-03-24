// ============================================
// Rental Living OS - AI Service
// Powered by z-ai-web-dev-sdk
// ============================================

import ZAI from 'z-ai-web-dev-sdk';

// ============================================
// AI CLIENT INITIALIZATION
// ============================================

let zaiClient: Awaited<ReturnType<typeof ZAI.create>> | null = null;

async function getAIClient() {
  if (!zaiClient) {
    zaiClient = await ZAI.create();
  }
  return zaiClient;
}

// ============================================
// TYPES
// ============================================

export interface ParsedExpense {
  amount: number;
  description: string;
  category: string;
  date?: string;
  merchant?: string;
  confidence: number;
}

export interface AISpendingInsight {
  type: 'warning' | 'tip' | 'achievement' | 'prediction';
  title: string;
  message: string;
  actionable?: boolean;
  action?: string;
}

export interface AIChatResponse {
  response: string;
  suggestions?: string[];
  action?: {
    type: 'add_expense' | 'settle_up' | 'view_report';
    data?: Record<string, unknown>;
  };
}

// ============================================
// EXPENSE PARSING (Natural Language)
// ============================================

const EXPENSE_PARSING_PROMPT = `You are an expense parsing assistant for a shared living app in India.
Parse the user's natural language input into structured expense data.

Rules:
- Amount is always in INR (Indian Rupees)
- Common categories: GROCERIES, UTILITIES, RENT, DINING, INTERNET, ELECTRICITY, WATER, GAS, CLEANING, TRANSPORT, ENTERTAINMENT, REPAIRS, OTHERS
- Extract merchant name if mentioned
- If no amount is found, return null for amount
- If no clear description, return null for description
- Date should be in ISO format if mentioned

Return ONLY valid JSON, no other text.

User input: {input}

Return format:
{
  "amount": number | null,
  "description": "string" | null,
  "category": "CATEGORY" | null,
  "merchant": "string" | null,
  "date": "ISO date string" | null,
  "confidence": 0-1
}`;

export async function parseExpenseFromText(input: string): Promise<ParsedExpense | null> {
  try {
    const zai = await getAIClient();
    
    const completion = await zai.chat.completions.create({
      messages: [
        {
          role: 'system',
          content: 'You are a precise expense parsing assistant. Always return valid JSON only.',
        },
        {
          role: 'user',
          content: EXPENSE_PARSING_PROMPT.replace('{input}', input),
        },
      ],
      temperature: 0.1,
      max_tokens: 200,
    });

    const responseText = completion.choices[0]?.message?.content;
    
    if (!responseText) return null;
    
    // Extract JSON from response
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return null;
    
    const parsed = JSON.parse(jsonMatch[0]) as ParsedExpense;
    
    // Validate minimum requirements
    if (!parsed.amount || parsed.amount <= 0) return null;
    
    return {
      amount: parsed.amount,
      description: parsed.description || input,
      category: parsed.category || 'OTHERS',
      merchant: parsed.merchant,
      date: parsed.date,
      confidence: parsed.confidence || 0.5,
    };
  } catch (error) {
    console.error('Error parsing expense:', error);
    return null;
  }
}

// ============================================
// SMART CATEGORIZATION
// ============================================

const CATEGORIZATION_PROMPT = `Categorize this expense for a shared living home in India.
Choose the best fitting category from: GROCERIES, UTILITIES, RENT, DINING, INTERNET, ELECTRICITY, WATER, GAS, CLEANING, TRANSPORT, ENTERTAINMENT, REPAIRS, OTHERS

Expense: {description}
Amount: ₹{amount}

Return ONLY the category name, nothing else.`;

export async function categorizeExpense(description: string, amount: number): Promise<string> {
  try {
    const zai = await getAIClient();
    
    const completion = await zai.chat.completions.create({
      messages: [
        {
          role: 'user',
          content: CATEGORIZATION_PROMPT
            .replace('{description}', description)
            .replace('{amount}', amount.toString()),
        },
      ],
      temperature: 0.1,
      max_tokens: 20,
    });

    const category = completion.choices[0]?.message?.content?.trim().toUpperCase();
    
    // Validate category
    const validCategories = [
      'GROCERIES', 'UTILITIES', 'RENT', 'DINING', 'INTERNET', 
      'ELECTRICITY', 'WATER', 'GAS', 'CLEANING', 'TRANSPORT', 
      'ENTERTAINMENT', 'REPAIRS', 'OTHERS'
    ];
    
    return validCategories.includes(category || '') ? category! : 'OTHERS';
  } catch (error) {
    console.error('Error categorizing expense:', error);
    return 'OTHERS';
  }
}

// ============================================
// AI SPENDING INSIGHTS
// ============================================

const INSIGHTS_PROMPT = `You are a financial advisor for shared living expenses in India.
Analyze the spending data and generate 3-5 actionable insights.

Spending Data:
- Total this month: ₹{totalThisMonth}
- Total last month: ₹{totalLastMonth}
- Top categories: {topCategories}
- Member contributions: {memberContributions}
- Outstanding settlements: ₹{outstanding}
- Recent expenses: {recentExpenses}

Generate insights about:
1. Spending trends (up/down/savings opportunities)
2. Category analysis (where money goes)
3. Settlement recommendations
4. Budget tips for shared living
5. Any anomalies or warnings

Return JSON array:
[
  {
    "type": "warning|tip|achievement|prediction",
    "title": "Short title",
    "message": "Detailed insight message",
    "actionable": true/false,
    "action": "suggested action if actionable"
  }
]`;

export async function generateSpendingInsights(data: {
  totalThisMonth: number;
  totalLastMonth: number;
  topCategories: { category: string; total: number }[];
  memberContributions: { name: string; amount: number }[];
  outstanding: number;
  recentExpenses: { description: string; amount: number }[];
}): Promise<AISpendingInsight[]> {
  try {
    const zai = await getAIClient();
    
    const prompt = INSIGHTS_PROMPT
      .replace('{totalThisMonth}', data.totalThisMonth.toString())
      .replace('{totalLastMonth}', data.totalLastMonth.toString())
      .replace('{topCategories}', JSON.stringify(data.topCategories))
      .replace('{memberContributions}', JSON.stringify(data.memberContributions))
      .replace('{outstanding}', data.outstanding.toString())
      .replace('{recentExpenses}', JSON.stringify(data.recentExpenses.slice(0, 10)));
    
    const completion = await zai.chat.completions.create({
      messages: [
        {
          role: 'system',
          content: 'You are a helpful financial advisor. Always return valid JSON arrays.',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      temperature: 0.7,
      max_tokens: 500,
    });

    const responseText = completion.choices[0]?.message?.content;
    
    if (!responseText) return getFallbackInsights(data);
    
    const jsonMatch = responseText.match(/\[[\s\S]*\]/);
    if (!jsonMatch) return getFallbackInsights(data);
    
    return JSON.parse(jsonMatch[0]) as AISpendingInsight[];
  } catch (error) {
    console.error('Error generating insights:', error);
    return getFallbackInsights(data);
  }
}

function getFallbackInsights(data: {
  totalThisMonth: number;
  totalLastMonth: number;
  outstanding: number;
}): AISpendingInsight[] {
  const insights: AISpendingInsight[] = [];
  
  if (data.totalThisMonth > data.totalLastMonth * 1.2) {
    insights.push({
      type: 'warning',
      title: 'Spending Alert',
      message: `Your spending this month is ${Math.round((data.totalThisMonth / data.totalLastMonth - 1) * 100)}% higher than last month. Consider reviewing your expenses.`,
      actionable: true,
      action: 'View expense breakdown',
    });
  }
  
  if (data.outstanding > 5000) {
    insights.push({
      type: 'tip',
      title: 'Settlement Pending',
      message: `₹${data.outstanding.toLocaleString()} is outstanding in settlements. Settle up to keep finances clear.`,
      actionable: true,
      action: 'View settlements',
    });
  }
  
  return insights;
}

// ============================================
// AI CHAT ASSISTANT
// ============================================

const CHAT_SYSTEM_PROMPT = `You are a helpful AI assistant for Rental Living OS - a shared living expense management app in India.

You can help users with:
- Adding expenses (parse natural language like "paid 500 for electricity")
- Checking balances ("what do I owe?")
- Viewing reports ("show this month's expenses")
- Settlement advice ("who should I pay?")
- Budget tips and insights

Current context:
- User: {userName}
- Home: {homeName}
- User's balance: ₹{userBalance}
- Total expenses this month: ₹{totalExpenses}

Be concise, helpful, and conversational. Use Indian English and currency (₹).
If the user wants to add an expense, include an action object in your response.

Response format (JSON):
{
  "response": "Your response text",
  "suggestions": ["suggested follow-up 1", "suggested follow-up 2"],
  "action": {
    "type": "add_expense",
    "data": { "amount": 500, "description": "...", "category": "..." }
  }
}

Only include action if user explicitly wants to add/do something.`;

export async function chatWithAssistant(
  message: string,
  context: {
    userName: string;
    homeName: string;
    userBalance: number;
    totalExpenses: number;
  }
): Promise<AIChatResponse> {
  try {
    const zai = await getAIClient();
    
    const systemPrompt = CHAT_SYSTEM_PROMPT
      .replace('{userName}', context.userName || 'User')
      .replace('{homeName}', context.homeName || 'Home')
      .replace('{userBalance}', context.userBalance.toString())
      .replace('{totalExpenses}', context.totalExpenses.toString());
    
    const completion = await zai.chat.completions.create({
      messages: [
        {
          role: 'system',
          content: systemPrompt,
        },
        {
          role: 'user',
          content: message,
        },
      ],
      temperature: 0.7,
      max_tokens: 500,
    });

    const responseText = completion.choices[0]?.message?.content;
    
    if (!responseText) {
      return {
        response: "I'm here to help! You can ask me about your expenses, balances, or say something like 'I paid 500 for groceries' to add an expense.",
        suggestions: ['What do I owe?', 'Add an expense', 'Show this month\'s spending'],
      };
    }
    
    // Try to parse as JSON
    try {
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]) as AIChatResponse;
      }
    } catch {
      // Not JSON, return as plain text
    }
    
    return {
      response: responseText,
      suggestions: ['What do I owe?', 'Add an expense', 'Show spending insights'],
    };
  } catch (error) {
    console.error('Error in chat:', error);
    return {
      response: "I'm having trouble processing that right now. Please try again.",
      suggestions: ['Try again'],
    };
  }
}

// ============================================
// RECEIPT OCR (Vision)
// ============================================

export async function extractExpenseFromReceipt(imageBase64: string): Promise<ParsedExpense | null> {
  try {
    const zai = await getAIClient();
    
    // Use vision model to analyze receipt
    const completion = await zai.chat.completions.create({
      messages: [
        {
          role: 'system',
          content: 'You are a receipt scanner. Extract the total amount, merchant name, and date from the receipt image. Return ONLY valid JSON.',
        },
        {
          role: 'user',
          content: [
            {
              type: 'image_url',
              image_url: {
                url: `data:image/jpeg;base64,${imageBase64}`,
              },
            },
            {
              type: 'text',
              text: 'Extract total amount, merchant, date, and items if visible. Return JSON: { "amount": number, "description": "merchant or items", "merchant": "name", "date": "ISO date", "category": "CATEGORY", "confidence": 0-1 }',
            },
          ],
        },
      ],
      temperature: 0.1,
      max_tokens: 200,
    });

    const responseText = completion.choices[0]?.message?.content;
    
    if (!responseText) return null;
    
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return null;
    
    const parsed = JSON.parse(jsonMatch[0]) as ParsedExpense;
    
    return {
      amount: parsed.amount,
      description: parsed.description || 'Receipt expense',
      category: parsed.category || 'OTHERS',
      merchant: parsed.merchant,
      date: parsed.date,
      confidence: parsed.confidence || 0.7,
    };
  } catch (error) {
    console.error('Error extracting from receipt:', error);
    return null;
  }
}

// ============================================
// EXPENSE MEMO GENERATION
// ============================================

export async function generateExpenseMemo(expenses: { description: string; amount: number; category: string }[]): Promise<string> {
  try {
    const zai = await getAIClient();
    
    const completion = await zai.chat.completions.create({
      messages: [
        {
          role: 'system',
          content: 'Generate a brief, friendly summary of these shared expenses in Indian English.',
        },
        {
          role: 'user',
          content: JSON.stringify(expenses),
        },
      ],
      temperature: 0.7,
      max_tokens: 100,
    });

    return completion.choices[0]?.message?.content || 'Shared expenses';
  } catch {
    return 'Shared expenses';
  }
}

// ============================================
// PREDICTIVE ANALYTICS
// ============================================

export async function predictMonthlyExpense(historicalData: {
  month: string;
  total: number;
}[]): Promise<{ predicted: number; confidence: number }> {
  try {
    const zai = await getAIClient();
    
    const completion = await zai.chat.completions.create({
      messages: [
        {
          role: 'system',
          content: 'Analyze the historical expense data and predict next month\'s total. Return JSON: { "predicted": number, "confidence": 0-1 }',
        },
        {
          role: 'user',
          content: JSON.stringify(historicalData),
        },
      ],
      temperature: 0.3,
      max_tokens: 100,
    });

    const responseText = completion.choices[0]?.message?.content;
    
    if (!responseText) {
      // Fallback: simple average
      const avg = historicalData.reduce((sum, d) => sum + d.total, 0) / historicalData.length;
      return { predicted: Math.round(avg), confidence: 0.5 };
    }
    
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      const avg = historicalData.reduce((sum, d) => sum + d.total, 0) / historicalData.length;
      return { predicted: Math.round(avg), confidence: 0.5 };
    }
    
    return JSON.parse(jsonMatch[0]);
  } catch (error) {
    console.error('Error predicting expenses:', error);
    const avg = historicalData.reduce((sum, d) => sum + d.total, 0) / historicalData.length;
    return { predicted: Math.round(avg), confidence: 0.5 };
  }
}
