# Alexa Voice-Based Personal Finance Organizer

A serverless personal finance tracker built with Amazon Alexa and AWS services. Users register transactions and check balances using only voice commands—no mobile app, no web interface, no forms.

## Features

- Register expenses and income via voice
- Query current balance
- Fully serverless architecture
- Built with AWS Free Tier services

## Architecture

- **Amazon Alexa Skill** – Voice interface
- **AWS Lambda** – Business logic (Node.js)
- **Amazon DynamoDB** – Data persistence
- **AWS IAM** – Security and permissions

## How It Works

1. User speaks a command to Alexa
2. Alexa processes the voice input
3. AWS Lambda function is triggered
4. Lambda executes the business logic
5. Data is stored/retrieved from DynamoDB
6. Alexa responds with voice output

## Project Structure

```
.
├── interaction-model/
│   └── model.json
├── lambda/
│   └── index.js
└── README.md
```

## Technologies

- Node.js
- AWS Lambda
- Amazon DynamoDB
- Alexa Skills Kit (ASK)
- AWS IAM

---

**Disclaimer:** Educational project, not intended for production use.
