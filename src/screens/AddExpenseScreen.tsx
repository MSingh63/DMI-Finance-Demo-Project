import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  Alert
} from 'react-native';
import { Formik } from 'formik';
import * as Yup from 'yup';
import {
  Button,
  TextInput,
  Title,
  Card,
  Menu,
  Divider,
  Text,
  RadioButton,
  HelperText
} from 'react-native-paper';
import { useDispatch } from 'react-redux';
import { useNavigation } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { format } from 'date-fns';

import { addTransaction } from '../store/slices/transactionsSlice';
import DatabaseService from '../services/database.service';
import { Transaction } from '../types';

const categories = [
  { label: 'Food & Dining', value: 'Food & Dining', icon: 'food', color: '#FF6B6B' },
  { label: 'Shopping', value: 'Shopping', icon: 'shopping', color: '#4ECDC4' },
  { label: 'Transport', value: 'Transport', icon: 'car', color: '#45B7D1' },
  { label: 'Entertainment', value: 'Entertainment', icon: 'movie', color: '#96CEB4' },
  { label: 'Bills', value: 'Bills', icon: 'file-document', color: '#FFEAA7' },
  { label: 'Healthcare', value: 'Healthcare', icon: 'hospital', color: '#DDA0DD' },
  { label: 'Transfer', value: 'Transfer', icon: 'swap-horizontal', color: '#98D8C8' },
  { label: 'Salary', value: 'Salary', icon: 'cash', color: '#F7DC6F' },
  { label: 'Investments', value: 'Investments', icon: 'chart-line', color: '#FF8A65' },
  { label: 'Groceries', value: 'Groceries', icon: 'basket', color: '#81C784' },
  { label: 'Other', value: 'Other', icon: 'dots-horizontal', color: '#BBBBBB' }
];

const banks = [
  'HDFC Bank',
  'ICICI Bank',
  'Axis Bank',
  'SBI',
  'Kotak Mahindra Bank',
  'Yes Bank',
  'Other'
];

const validationSchema = Yup.object().shape({
  amount: Yup.number()
    .required('Amount is required')
    .positive('Amount must be positive')
    .typeError('Amount must be a number'),
  category: Yup.string().required('Category is required'),
  type: Yup.string().required('Transaction type is required'),
  description: Yup.string().max(200, 'Description too long'),
  notes: Yup.string().max(500, 'Notes too long'),
  date: Yup.date().required('Date is required'),
  bankName: Yup.string()
});

export default function AddExpenseScreen() {
  const dispatch = useDispatch();
  const navigation = useNavigation();
  
  const [showCategoryMenu, setShowCategoryMenu] = useState(false);
  const [showBankMenu, setShowBankMenu] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<any>(null);
  const [selectedBank, setSelectedBank] = useState('');

  const initialValues = {
    amount: '',
    category: '',
    type: 'debit',
    description: '',
    notes: '',
    date: new Date(),
    bankName: ''
  };

  const handleSubmit = async (values: typeof initialValues, { resetForm }: any) => {
    try {
      const transaction: Transaction = {
        id: `manual_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        amount: parseFloat(values.amount),
        type: values.type as 'debit' | 'credit',
        date: values.date.toISOString(),
        bankName: values.bankName || 'Manual Entry',
        description: values.description,
        category: values.category,
        source: 'manual',
        notes: values.notes,
        isProcessed: true
      };

      
      await DatabaseService.addTransaction(transaction);
      
      
      if (values.bankName) {
        await DatabaseService.updateBankBalance(
          values.bankName,
          transaction.amount,
          transaction.type
        );
      }
      
      
      dispatch(addTransaction(transaction));
      
      
      Alert.alert(
        'Success',
        'Transaction added successfully!',
        [
          {
            text: 'OK',
            onPress: () => {
              resetForm();
              navigation.goBack();
            }
          }
        ]
      );
    } catch (error: any) {
      console.error('Error adding transaction:', error);
      Alert.alert(
        'Error',
        error.message || 'Failed to add transaction. Please try again.'
      );
    }
  };

  const formatCurrency = (amount: string) => {
    if (!amount) return '';
    const num = parseFloat(amount.replace(/[^0-9.]/g, ''));
    if (isNaN(num)) return '';
    return `₹${num.toLocaleString('en-IN')}`;
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        <ScrollView 
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Card style={styles.card}>
            <Card.Content>
              <Title style={styles.title}>Add Transaction</Title>
              
              <Formik
                initialValues={initialValues}
                validationSchema={validationSchema}
                onSubmit={handleSubmit}
                validateOnChange={true}
              >
                {({
                  handleChange,
                  handleBlur,
                  handleSubmit,
                  setFieldValue,
                  values,
                  errors,
                  touched,
                  isValid,
                  dirty
                }) => (
                  <View style={styles.form}>
            
                    <View style={styles.typeContainer}>
                      <Text style={styles.label}>Transaction Type *</Text>
                      <View style={styles.radioGroup}>
                        <View style={styles.radioItem}>
                          <RadioButton.Android
                            value="debit"
                            status={values.type === 'debit' ? 'checked' : 'unchecked'}
                            onPress={() => setFieldValue('type', 'debit')}
                            color="#6200ee"
                          />
                          <Text 
                            style={[
                              styles.radioLabel,
                              values.type === 'debit' && styles.radioLabelActive
                            ]}
                            onPress={() => setFieldValue('type', 'debit')}
                          >
                            Expense
                          </Text>
                        </View>
                        <View style={styles.radioItem}>
                          <RadioButton.Android
                            value="credit"
                            status={values.type === 'credit' ? 'checked' : 'unchecked'}
                            onPress={() => setFieldValue('type', 'credit')}
                            color="#6200ee"
                          />
                          <Text 
                            style={[
                              styles.radioLabel,
                              values.type === 'credit' && styles.radioLabelActive
                            ]}
                            onPress={() => setFieldValue('type', 'credit')}
                          >
                            Income
                          </Text>
                        </View>
                      </View>
                      {touched.type && errors.type && (
                        <HelperText type="error" visible={true}>
                          {errors.type}
                        </HelperText>
                      )}
                    </View>

                
                    <View style={styles.inputGroup}>
                      <Text style={styles.label}>Amount *</Text>
                      <TextInput
                        value={values.amount}
                        onChangeText={(text) => {
                          // Allow only numbers and decimal point
                          const cleaned = text.replace(/[^0-9.]/g, '');
                          // Ensure only one decimal point
                          const parts = cleaned.split('.');
                          if (parts.length > 2) {
                            // If more than one decimal point, keep only the first
                            setFieldValue('amount', parts[0] + '.' + parts.slice(1).join(''));
                          } else {
                            setFieldValue('amount', cleaned);
                          }
                        }}
                        onBlur={handleBlur('amount')}
                        keyboardType="decimal-pad"
                        mode="outlined"
                        left={<TextInput.Icon icon="currency-inr" />}
                        error={touched.amount && !!errors.amount}
                        style={styles.input}
                        placeholder="0.00"
                      />
                      {values.amount ? (
                        <Text style={styles.amountPreview}>
                          {formatCurrency(values.amount)}
                        </Text>
                      ) : null}
                      {touched.amount && errors.amount && (
                        <HelperText type="error" visible={true}>
                          {errors.amount}
                        </HelperText>
                      )}
                    </View>

            
                    <View style={styles.inputGroup}>
                      <Text style={styles.label}>Category *</Text>
                      <Menu
                        visible={showCategoryMenu}
                        onDismiss={() => setShowCategoryMenu(false)}
                        anchor={
                          <Button
                            mode="outlined"
                            onPress={() => setShowCategoryMenu(true)}
                            style={styles.selectButton}
                            contentStyle={styles.selectButtonContent}
                            icon={() => selectedCategory ? (
                              <Icon 
                                name={selectedCategory.icon} 
                                size={20} 
                                color={selectedCategory.color} 
                              />
                            ) : (
                              <Icon name="menu-down" size={20} color="#666" />
                            )}
                          >
                            {values.category || 'Select Category'}
                          </Button>
                        }
                        style={styles.menu}
                      >
                        {categories.map((cat) => (
                          <Menu.Item
                            key={cat.value}
                            onPress={() => {
                              setFieldValue('category', cat.value);
                              setSelectedCategory(cat);
                              setShowCategoryMenu(false);
                            }}
                            title={cat.label}
                            leadingIcon={() => (
                              <Icon name={cat.icon} size={20} color={cat.color} />
                            )}
                            style={styles.menuItem}
                          />
                        ))}
                      </Menu>
                      {touched.category && errors.category && (
                        <HelperText type="error" visible={true}>
                          {errors.category}
                        </HelperText>
                      )}
                    </View>

                    
                    <View style={styles.inputGroup}>
                      <Text style={styles.label}>Bank (Optional)</Text>
                      <Menu
                        visible={showBankMenu}
                        onDismiss={() => setShowBankMenu(false)}
                        anchor={
                          <Button
                            mode="outlined"
                            onPress={() => setShowBankMenu(true)}
                            style={styles.selectButton}
                            contentStyle={styles.selectButtonContent}
                            icon="bank"
                          >
                            {values.bankName || 'Select Bank'}
                          </Button>
                        }
                        style={styles.menu}
                      >
                        <Menu.Item
                          onPress={() => {
                            setFieldValue('bankName', '');
                            setSelectedBank('');
                            setShowBankMenu(false);
                          }}
                          title="None"
                          leadingIcon="close"
                        />
                        <Divider />
                        {banks.map((bank) => (
                          <Menu.Item
                            key={bank}
                            onPress={() => {
                              setFieldValue('bankName', bank);
                              setSelectedBank(bank);
                              setShowBankMenu(false);
                            }}
                            title={bank}
                            leadingIcon="bank"
                          />
                        ))}
                      </Menu>
                    </View>

                    
                    <View style={styles.inputGroup}>
                      <Text style={styles.label}>Date *</Text>
                      <Button
                        mode="outlined"
                        onPress={() => setShowDatePicker(true)}
                        style={styles.selectButton}
                        contentStyle={styles.selectButtonContent}
                        icon="calendar"
                      >
                        {format(values.date, 'dd MMM yyyy')}
                      </Button>
                      {showDatePicker && (
                        <DateTimePicker
                          value={values.date}
                          mode="date"
                          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                          onChange={(event, date) => {
                            setShowDatePicker(false);
                            if (date) setFieldValue('date', date);
                          }}
                          maximumDate={new Date()}
                        />
                      )}
                      {touched.date && errors.date && (
                        <HelperText type="error" visible={true}>
                          {errors.date as string}
                        </HelperText>
                      )}
                    </View>

                
                    <View style={styles.inputGroup}>
                      <Text style={styles.label}>Description</Text>
                      <TextInput
                        value={values.description}
                        onChangeText={handleChange('description')}
                        onBlur={handleBlur('description')}
                        mode="outlined"
                        multiline
                        numberOfLines={2}
                        style={styles.input}
                        error={touched.description && !!errors.description}
                        placeholder="What was this transaction for?"
                      />
                      {touched.description && errors.description && (
                        <HelperText type="error" visible={true}>
                          {errors.description}
                        </HelperText>
                      )}
                    </View>

                
                    <View style={styles.inputGroup}>
                      <Text style={styles.label}>Notes (Optional)</Text>
                      <TextInput
                        value={values.notes}
                        onChangeText={handleChange('notes')}
                        onBlur={handleBlur('notes')}
                        mode="outlined"
                        multiline
                        numberOfLines={3}
                        style={styles.input}
                        error={touched.notes && !!errors.notes}
                        placeholder="Additional notes..."
                      />
                      {touched.notes && errors.notes && (
                        <HelperText type="error" visible={true}>
                          {errors.notes}
                        </HelperText>
                      )}
                    </View>

            
                    <Button
                      mode="contained"
                      onPress={handleSubmit as any}
                      style={styles.submitButton}
                      icon="check"
                      disabled={!isValid || !dirty}
                      loading={false}
                    >
                      Add Transaction
                    </Button>
                    
                    <Button
                      mode="outlined"
                      onPress={() => navigation.goBack()}
                      style={styles.cancelButton}
                    >
                      Cancel
                    </Button>
                  </View>
                )}
              </Formik>
            </Card.Content>
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5'
  },
  keyboardView: {
    flex: 1
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32
  },
  card: {
    elevation: 4,
    borderRadius: 12,
    backgroundColor: 'white'
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 24,
    textAlign: 'center',
    color: '#333'
  },
  form: {
    gap: 20
  },
  typeContainer: {
    marginBottom: 8
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8
  },
  radioGroup: {
    flexDirection: 'row',
    gap: 24
  },
  radioItem: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  radioLabel: {
    fontSize: 16,
    color: '#666',
    marginLeft: 8
  },
  radioLabelActive: {
    color: '#333',
    fontWeight: '600'
  },
  inputGroup: {
    gap: 4
  },
  input: {
    backgroundColor: 'white'
  },
  selectButton: {
    borderColor: '#ccc',
    justifyContent: 'flex-start'
  },
  selectButtonContent: {
    justifyContent: 'space-between'
  },
  amountPreview: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
    marginLeft: 4
  },
  menu: {
    marginTop: 8
  },
  menuItem: {
    paddingVertical: 8
  },
  submitButton: {
    backgroundColor: '#6200ee',
    paddingVertical: 8,
    marginTop: 8,
    borderRadius: 8
  },
  cancelButton: {
    marginTop: 12,
    borderColor: '#ccc'
  }
});