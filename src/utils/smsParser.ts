import { Transaction } from '../types';

const BANK_SENDERS = [
  'AXISBK', 'HDFCBK', 'ICICIB', 'SBIBNK', 'KOTAKB',
  'YESBNK', 'BOIIND', 'CITIBK', 'UBIBAN', 'PNBBAN',
  'IDFBK', 'RBLBNK', 'FDRL', 'CUB', 'INDUS'
];

const DEBIT_KEYWORDS = [
  'debited', 'spent', 'purchase', 'paid', 'withdrawn',
  'deducted', 'charged', 'purchased', 'used', 'withdrawal'
];

const CREDIT_KEYWORDS = [
  'credited', 'received', 'deposited', 'refund',
  'cashback', 'interest', 'deposit', 'credited by'
];

export class SMSParser {
  static isBankMessage(sender: string): boolean {
    const senderUpper = sender.toUpperCase();
    return BANK_SENDERS.some(bank => senderUpper.includes(bank));
  }

  static parseSMS(sms: string, sender: string): Transaction | null {
    try {
      const amountPatterns = [
        /(?:Rs\.?|INR|₹)\s*([\d,]+(?:\.\d{2})?)/i,
        /(\d+(?:,\d+)*(?:\.\d{2}))/,
        /amount[\s:]*([\d,]+(?:\.\d{2})?)/i
      ];

      let amountMatch = null;
      for (const pattern of amountPatterns) {
        amountMatch = sms.match(pattern);
        if (amountMatch) break;
      }

      if (!amountMatch) return null;

      const amount = parseFloat(amountMatch[1].replace(/,/g, ''));
      if (isNaN(amount)) return null;

      const smsLower = sms.toLowerCase();
      const isDebit = DEBIT_KEYWORDS.some(keyword => smsLower.includes(keyword));
      const isCredit = CREDIT_KEYWORDS.some(keyword => smsLower.includes(keyword));
      const type = isDebit ? 'debit' : isCredit ? 'credit' : 'unknown';
      if (type === 'unknown') return null;

      const datePatterns = [
        /(\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4})/,
        /(\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4})/i,
        /on\s+(\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4})/i
      ];

      let dateMatch = null;
      for (const pattern of datePatterns) {
        dateMatch = sms.match(pattern);
        if (dateMatch) break;
      }

      const date = dateMatch ? new Date(dateMatch[1]) : new Date();
      
      const bankName = this.extractBankName(sender);
      
      const description = this.extractDescription(sms);
      
      const category = this.categorizeTransaction(description);

      return {
        id: `sms_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        amount,
        type,
        date: date.toISOString(),
        bankName,
        description: description.substring(0, 100),
        category,
        source: 'sms',
        originalSMS: sms.substring(0, 500),
        isProcessed: false
      };
    } catch (error) {
      console.error('Error parsing SMS:', error);
      return null;
    }
  }

  private static extractBankName(sender: string): string {
    const bankMap: Record<string, string> = {
      'AXISBK': 'Axis Bank',
      'HDFCBK': 'HDFC Bank',
      'ICICIB': 'ICICI Bank',
      'SBIBNK': 'State Bank of India',
      'KOTAKB': 'Kotak Mahindra Bank',
      'YESBNK': 'Yes Bank',
      'BOIIND': 'Bank of India',
      'CITIBK': 'Citibank',
      'UBIBAN': 'Union Bank',
      'PNBBAN': 'Punjab National Bank',
      'IDFBK': 'IDFC Bank',
      'RBLBNK': 'RBL Bank',
      'FDRL': 'Federal Bank',
      'CUB': 'City Union Bank',
      'INDUS': 'IndusInd Bank'
    };

    const senderUpper = sender.toUpperCase();
    for (const [code, name] of Object.entries(bankMap)) {
      if (senderUpper.includes(code)) {
        return name;
      }
    }

    const bankCodeMatch = senderUpper.match(/[A-Z]{4,6}/);
    if (bankCodeMatch) {
      return bankCodeMatch[0];
    }

    return 'Unknown Bank';
  }

  private static extractDescription(sms: string): string {
    let description = sms
      .replace(/(?:Rs\.?|INR|₹)\s*[\d,]+(?:\.\d{2})?/gi, '')
      .replace(/\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4}/g, '')
      .replace(/avbl\s+bal(?:ance)?\s*[:]?\s*[₹]?\s*[\d,]+(?:\.\d{2})?/gi, '')
      .replace(/(?:ref|trn|txn|transaction)\s*(?:no|id|ref)?\s*[:]?\s*[A-Z0-9]+/gi, '')
      .replace(/\b(?:debited|credited|from|to|account|card|upi|imps|neft|rtgs)\b/gi, '')
      .trim();

    description = description.replace(/\s+/g, ' ');

    const sentences = description.split(/[.,]/);
    if (sentences.length > 0) {
      description = sentences[0].trim();
    }

    return description || 'Transaction';
  }

  private static categorizeTransaction(description: string): string {
    const descLower = description.toLowerCase();
    
    const categories: Record<string, string[]> = {
      'Food & Dining': ['swiggy', 'zomato', 'restaurant', 'cafe', 'food', 'dining', 'eat', 'pizza', 'burger', 'coffee'],
      'Shopping': ['amazon', 'flipkart', 'myntra', 'ajio', 'shopping', 'store', 'purchase', 'market'],
      'Transport': ['uber', 'ola', 'rapido', 'metro', 'fuel', 'petrol', 'diesel', 'taxi', 'auto'],
      'Entertainment': ['netflix', 'hotstar', 'prime', 'movie', 'theater', 'concert', 'game', 'spotify'],
      'Bills': ['electricity', 'water', 'gas', 'bill', 'recharge', 'mobile', 'internet', 'dth'],
      'Healthcare': ['hospital', 'medicine', 'pharmacy', 'doctor', 'medical', 'lab', 'test'],
      'Transfer': ['transfer', 'sent to', 'received from', 'upi', 'imps', 'neft', 'rtgs', 'bank transfer'],
      'ATM': ['atm', 'cash withdrawal', 'withdrawn', 'cash'],
      'Salary': ['salary', 'credited salary', 'income', 'credit salary'],
      'Investments': ['mutual fund', 'stock', 'investment', 'sip', 'demate'],
      'Groceries': ['bigbasket', 'grocery', 'vegetable', 'fruit', 'milk', 'bread']
    };

    for (const [category, keywords] of Object.entries(categories)) {
      if (keywords.some(keyword => descLower.includes(keyword))) {
        return category;
      }
    }

    return 'Other';
  }
}