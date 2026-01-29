
Smart Expense Tracker

Setup:
1. npm install
2. cd android && ./gradlew clean
3. npx react-native run-android

Permissions:
- READ_SMS
- RECEIVE_SMS

Notes:
- Uses Redux Toolkit for state
- SQLite for local storage
- SMS parsing logic can be extended in services/smsParser.ts
