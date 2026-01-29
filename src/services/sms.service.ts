import { Platform } from 'react-native';
import { SMSParser } from '../utils/smsParser';
import DatabaseService from './database.service';
import { request, PERMISSIONS, RESULTS } from 'react-native-permissions';


const mockSMSReceiver = {
  startReceiver: () => console.log('Mock: SMS receiver started'),
  stopReceiver: () => console.log('Mock: SMS receiver stopped'),
  addSmsListener: (callback: (sms: any) => void) => {
    setTimeout(() => {
      const testSMS = {
        originatingAddress: 'HDFCBK',
        body: 'Alert: Rs. 1,500.00 debited from A/c XX1234 on 15/12/2023. Info: SWIGGY. Avl Bal: Rs. 25,000.00',
        timestamp: Date.now()
      };
      callback(testSMS);
    }, 3000);
  },
  removeSmsListener: () => console.log('Mock: SMS listener removed')
};

class SMSService {
  private isListening = false;
  private smsModule: any;

  constructor() {
    
    if (Platform.OS === 'android') {
      try {
        this.smsModule = require('react-native-sms-receiver');
      } catch (error) {
        console.warn('SMS receiver module not available, using mock');
        this.smsModule = mockSMSReceiver;
      }
    } else {
      this.smsModule = mockSMSReceiver;
    }
  }

  async requestPermission(): Promise<boolean> {
    if (Platform.OS === 'android') {
      try {
        const result = await request(PERMISSIONS.ANDROID.READ_SMS);
        console.log('SMS Permission result:', result);
        return result === RESULTS.GRANTED;
      } catch (error) {
        console.error('Error requesting SMS permission:', error);
        return false;
      }
    }
    return true; 
  }

  async startListening(): Promise<void> {
    if (this.isListening) {
      console.log('SMS listener already running');
      return;
    }

    try {
      const hasPermission = await this.requestPermission();
      if (!hasPermission) {
        console.warn('SMS permission not granted');
        return;
      }

      console.log('Starting SMS listener...');

      this.smsModule.startReceiver(
        (status: string) => {
          console.log('SMS Receiver status:', status);
        },
        (error: any) => {
          console.error('SMS Receiver error:', error);
        }
      );

      this.smsModule.addSmsListener((sms: any) => {
        console.log('Received SMS:', sms);
        this.processSMS(sms);
      });

      this.isListening = true;
      console.log('SMS listener started successfully');

      this.processExistingSMS();
    } catch (error) {
      console.error('Error starting SMS listener:', error);
      this.isListening = false;
    }
  }

  stopListening(): void {
    try {
      if (this.smsModule && this.smsModule.removeSmsListener) {
        this.smsModule.removeSmsListener();
      }
      if (this.smsModule && this.smsModule.stopReceiver) {
        this.smsModule.stopReceiver();
      }
      this.isListening = false;
      console.log('SMS listener stopped');
    } catch (error) {
      console.error('Error stopping SMS listener:', error);
    }
  }

  private async processSMS(sms: any): Promise<void> {
    try {
      const { body, originatingAddress } = sms;
      
      console.log('Processing SMS from:', originatingAddress);
      console.log('SMS body:', body);

      if (SMSParser.isBankMessage(originatingAddress)) {
        console.log('Detected bank SMS');
        const transaction = SMSParser.parseSMS(body, originatingAddress);
        
        if (transaction) {
          console.log('Parsed transaction:', transaction);
          
          await DatabaseService.addTransaction(transaction);
        
          await DatabaseService.updateBankBalance(
            transaction.bankName || 'Unknown Bank',
            transaction.amount,
            transaction.type
          );
          
          console.log('Successfully processed transaction from SMS');
        } else {
          console.log('Could not parse transaction from SMS');
        }
      } else {
        console.log('Not a bank SMS, ignoring');
      }
    } catch (error) {
      console.error('Error processing SMS:', error);
    }
  }

  private async processExistingSMS(): Promise<void> {
    try {
      console.log('Processing existing SMS...');
      if (__DEV__) {
        await this.addTestTransactions();
      }
    } catch (error) {
      console.error('Error processing existing SMS:', error);
    }
  }

  private async addTestTransactions(): Promise<void> {
    console.log('Adding test transactions for development...');
    
    const testTransactions = [
      {
        id: `test_${Date.now()}_1`,
        amount: 1500,
        type: 'debit' as const,
        date: new Date().toISOString(),
        bankName: 'HDFC Bank',
        description: 'SWIGGY - Food Delivery',
        category: 'Food & Dining',
        source: 'sms' as const,
        originalSMS: 'Alert: Rs. 1,500.00 debited from A/c XX1234 on 15/12/2023. Info: SWIGGY',
        isProcessed: true
      },
      {
        id: `test_${Date.now()}_2`,
        amount: 3000,
        type: 'debit' as const,
        date: new Date(Date.now() - 86400000).toISOString(), 
        bankName: 'ICICI Bank',
        description: 'AMAZON - Shopping',
        category: 'Shopping',
        source: 'sms' as const,
        originalSMS: 'Rs. 3,000.00 debited for AMAZON.IN',
        isProcessed: true
      },
      {
        id: `test_${Date.now()}_3`,
        amount: 50000,
        type: 'credit' as const,
        date: new Date(Date.now() - 172800000).toISOString(), 
        bankName: 'Axis Bank',
        description: 'SALARY CREDIT',
        category: 'Salary',
        source: 'sms' as const,
        originalSMS: 'Credit Alert: Rs. 50,000.00 credited to your account',
        isProcessed: true
      },
      {
        id: `test_${Date.now()}_4`,
        amount: 500,
        type: 'debit' as const,
        date: new Date(Date.now() - 259200000).toISOString(), 
        bankName: 'SBI',
        description: 'PETROL PUMP',
        category: 'Transport',
        source: 'sms' as const,
        originalSMS: 'Debit of Rs. 500.00 at PETROL PUMP',
        isProcessed: true
      }
    ];

    for (const transaction of testTransactions) {
      try {
        await DatabaseService.addTransaction(transaction);
        await DatabaseService.updateBankBalance(
          transaction.bankName,
          transaction.amount,
          transaction.type
        );
      } catch (error) {
        console.error('Error adding test transaction:', error);
      }
    }
    
    console.log('Test transactions added successfully');
  }

  isActive(): boolean {
    return this.isListening;
  }
}

export default new SMSService();