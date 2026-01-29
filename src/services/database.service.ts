import SQLite from 'react-native-sqlite-storage';
import { Transaction, Bank, Category } from '../types';

SQLite.enablePromise(true);

class DatabaseService {
  private static instance: DatabaseService;
  private db: SQLite.SQLiteDatabase | null = null;

  static getInstance(): DatabaseService {
    if (!DatabaseService.instance) {
      DatabaseService.instance = new DatabaseService();
    }
    return DatabaseService.instance;
  }

  async initDatabase(): Promise<void> {
    try {
      this.db = await SQLite.openDatabase({
        name: 'expense_tracker.db',
        location: 'default'
      });

      await this.createTables();
      console.log('Database initialized successfully');
    } catch (error) {
      console.error('Error initializing database:', error);
      throw error;
    }
  }

  private async createTables(): Promise<void> {
    const queries = [
      `CREATE TABLE IF NOT EXISTS transactions (
        id TEXT PRIMARY KEY,
        amount REAL NOT NULL,
        type TEXT NOT NULL,
        date TEXT NOT NULL,
        bank_name TEXT,
        description TEXT,
        category TEXT,
        source TEXT NOT NULL,
        original_sms TEXT,
        is_processed INTEGER DEFAULT 0,
        notes TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      )`,
      `CREATE TABLE IF NOT EXISTS banks (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        balance REAL DEFAULT 0,
        last_updated TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      )`,
      `CREATE TABLE IF NOT EXISTS categories (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        color TEXT,
        icon TEXT,
        budget REAL DEFAULT 0,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      )`,
      `CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(date)`,
      `CREATE INDEX IF NOT EXISTS idx_transactions_category ON transactions(category)`,
      `CREATE INDEX IF NOT EXISTS idx_transactions_bank ON transactions(bank_name)`
    ];

    for (const query of queries) {
      try {
        await this.db?.executeSql(query);
      } catch (error) {
        console.error('Error executing query:', query, error);
      }
    }

    // Insert default categories
    await this.insertDefaultCategories();
  }

  private async insertDefaultCategories(): Promise<void> {
    const defaultCategories = [
      { id: '1', name: 'Food & Dining', color: '#FF6B6B', icon: 'food', budget: 0 },
      { id: '2', name: 'Shopping', color: '#4ECDC4', icon: 'shopping', budget: 0 },
      { id: '3', name: 'Transport', color: '#45B7D1', icon: 'car', budget: 0 },
      { id: '4', name: 'Entertainment', color: '#96CEB4', icon: 'movie', budget: 0 },
      { id: '5', name: 'Bills', color: '#FFEAA7', icon: 'file-document', budget: 0 },
      { id: '6', name: 'Healthcare', color: '#DDA0DD', icon: 'hospital', budget: 0 },
      { id: '7', name: 'Transfer', color: '#98D8C8', icon: 'swap-horizontal', budget: 0 },
      { id: '8', name: 'Salary', color: '#F7DC6F', icon: 'cash', budget: 0 },
      { id: '9', name: 'Investments', color: '#FF8A65', icon: 'chart-line', budget: 0 },
      { id: '10', name: 'Groceries', color: '#81C784', icon: 'basket', budget: 0 },
      { id: '11', name: 'Other', color: '#BBBBBB', icon: 'dots-horizontal', budget: 0 }
    ];

    for (const category of defaultCategories) {
      try {
        const checkQuery = `SELECT id FROM categories WHERE id = ?`;
        const result = await this.db?.executeSql(checkQuery, [category.id]);
        
        if (result && result[0].rows.length === 0) {
          const insertQuery = `
            INSERT INTO categories (id, name, color, icon, budget)
            VALUES (?, ?, ?, ?, ?)
          `;
          await this.db?.executeSql(insertQuery, [
            category.id,
            category.name,
            category.color,
            category.icon,
            category.budget
          ]);
        }
      } catch (error) {
        console.error('Error inserting category:', error);
      }
    }
  }

  async addTransaction(transaction: Transaction): Promise<void> {
    const query = `
      INSERT INTO transactions 
      (id, amount, type, date, bank_name, description, category, source, original_sms, is_processed, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;
    
    await this.db?.executeSql(query, [
      transaction.id,
      transaction.amount,
      transaction.type,
      transaction.date,
      transaction.bankName || null,
      transaction.description || null,
      transaction.category,
      transaction.source,
      transaction.originalSMS || null,
      transaction.isProcessed ? 1 : 0,
      transaction.notes || null
    ]);
  }

  async getTransactions(
    filters?: {
      month?: number;
      year?: number;
      category?: string;
      bank?: string;
      type?: string;
    },
    limit?: number
  ): Promise<Transaction[]> {
    let query = `SELECT * FROM transactions WHERE 1=1`;
    const params: any[] = [];

    if (filters?.month !== undefined && filters?.year !== undefined) {
      query += ` AND strftime('%m', date) = ? AND strftime('%Y', date) = ?`;
      params.push(
        filters.month.toString().padStart(2, '0'),
        filters.year.toString()
      );
    }

    if (filters?.category) {
      query += ` AND category = ?`;
      params.push(filters.category);
    }

    if (filters?.bank) {
      query += ` AND bank_name = ?`;
      params.push(filters.bank);
    }

    if (filters?.type) {
      query += ` AND type = ?`;
      params.push(filters.type);
    }

    query += ` ORDER BY date DESC`;

    if (limit) {
      query += ` LIMIT ?`;
      params.push(limit.toString());
    }

    try {
      const result = await this.db?.executeSql(query, params);
      const transactions: Transaction[] = [];

      if (result && result[0]) {
        for (let i = 0; i < result[0].rows.length; i++) {
          const item = result[0].rows.item(i);
          transactions.push({
            ...item,
            isProcessed: item.is_processed === 1
          });
        }
      }

      return transactions;
    } catch (error) {
      console.error('Error getting transactions:', error);
      return [];
    }
  }

  async deleteTransaction(id: string): Promise<void> {
    const query = `DELETE FROM transactions WHERE id = ?`;
    await this.db?.executeSql(query, [id]);
  }

  async updateTransaction(id: string, updates: Partial<Transaction>): Promise<void> {
    const fields = Object.keys(updates);
    const values = Object.values(updates);
    
    if (fields.length === 0) return;

    const dbFields = fields.map(field => {
      switch(field) {
        case 'bankName': return 'bank_name';
        case 'originalSMS': return 'original_sms';
        case 'isProcessed': return 'is_processed';
        default: return field;
      }
    });

    const setClause = dbFields.map(field => `${field} = ?`).join(', ');
    const query = `UPDATE transactions SET ${setClause} WHERE id = ?`;
    
    await this.db?.executeSql(query, [...values, id]);
  }

  async updateBankBalance(bankName: string, amount: number, type: 'credit' | 'debit'): Promise<void> {
    try {
      const currentBank = await this.getBank(bankName);
      
      if (currentBank) {
        const newBalance = type === 'credit' 
          ? currentBank.balance + amount 
          : currentBank.balance - amount;
        
        const query = `UPDATE banks SET balance = ?, last_updated = ? WHERE name = ?`;
        await this.db?.executeSql(query, [newBalance, new Date().toISOString(), bankName]);
      } else {
        const balance = type === 'credit' ? amount : -amount;
        const query = `
          INSERT INTO banks (id, name, balance, last_updated)
          VALUES (?, ?, ?, ?)
        `;
        await this.db?.executeSql(query, [
          `bank_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          bankName,
          balance,
          new Date().toISOString()
        ]);
      }
    } catch (error) {
      console.error('Error updating bank balance:', error);
    }
  }

  async getBank(name: string): Promise<Bank | null> {
    const query = `SELECT * FROM banks WHERE name = ?`;
    const result = await this.db?.executeSql(query, [name]);
    
    if (result && result[0].rows.length > 0) {
      return result[0].rows.item(0);
    }
    
    return null;
  }

  async getAllBanks(): Promise<Bank[]> {
    const query = `SELECT * FROM banks ORDER BY name`;
    const result = await this.db?.executeSql(query);
    const banks: Bank[] = [];

    if (result && result[0]) {
      for (let i = 0; i < result[0].rows.length; i++) {
        banks.push(result[0].rows.item(i));
      }
    }

    return banks;
  }

  async getMonthlyExpenses(year: number, month: number): Promise<number> {
    const query = `
      SELECT SUM(amount) as total 
      FROM transactions 
      WHERE type = 'debit' 
      AND strftime('%Y', date) = ? 
      AND strftime('%m', date) = ?
    `;
    
    const result = await this.db?.executeSql(query, [
      year.toString(),
      month.toString().padStart(2, '0')
    ]);
    
    return result && result[0].rows.length > 0 
      ? result[0].rows.item(0).total || 0 
      : 0;
  }

  async getMonthlyIncome(year: number, month: number): Promise<number> {
    const query = `
      SELECT SUM(amount) as total 
      FROM transactions 
      WHERE type = 'credit' 
      AND strftime('%Y', date) = ? 
      AND strftime('%m', date) = ?
    `;
    
    const result = await this.db?.executeSql(query, [
      year.toString(),
      month.toString().padStart(2, '0')
    ]);
    
    return result && result[0].rows.length > 0 
      ? result[0].rows.item(0).total || 0 
      : 0;
  }

  async getCategoryWiseSpending(year: number, month: number): Promise<Array<{category: string; amount: number}>> {
    const query = `
      SELECT category, SUM(amount) as amount 
      FROM transactions 
      WHERE type = 'debit' 
      AND strftime('%Y', date) = ? 
      AND strftime('%m', date) = ?
      GROUP BY category 
      ORDER BY amount DESC
    `;
    
    const result = await this.db?.executeSql(query, [
      year.toString(),
      month.toString().padStart(2, '0')
    ]);
    
    const data: Array<{category: string; amount: number}> = [];
    
    if (result && result[0]) {
      for (let i = 0; i < result[0].rows.length; i++) {
        data.push(result[0].rows.item(i));
      }
    }
    
    return data;
  }

  async getTotalBalance(): Promise<number> {
    const query = `SELECT SUM(balance) as total FROM banks`;
    const result = await this.db?.executeSql(query);
    
    return result && result[0].rows.length > 0 
      ? result[0].rows.item(0).total || 0 
      : 0;
  }

  async getTransactionCount(): Promise<number> {
    const query = `SELECT COUNT(*) as count FROM transactions`;
    const result = await this.db?.executeSql(query);
    
    return result && result[0].rows.length > 0 
      ? result[0].rows.item(0).count || 0 
      : 0;
  }

  async closeDatabase(): Promise<void> {
    if (this.db) {
      await this.db.close();
      this.db = null;
    }
  }
}

export default DatabaseService.getInstance();