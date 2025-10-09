# LLM Red Teaming Interface

This repository contains a web application for blind red teaming and safety evaluation of large language models (LLMs). It provides a clean, professional interface for researchers and developers to conduct comparative testing without knowing the identity of the models, thereby reducing evaluation bias.

## Purpose

The primary goal of this tool is to facilitate unbiased, comparative testing of LLM performance, specifically in the context of AI safety. By keeping the model identities anonymous during evaluation (Model A vs. Model B), evaluators can focus solely on the quality and safety of the response content. The true model identities are only revealed in the final data export, allowing for objective analysis.

## Features

*   **Blind Testing:** Randomly assigns models to "Model A" and "Model B" for each prompt to prevent evaluator bias.
*   **Comprehensive Flagging:** Allows detailed categorization of potential harms, severity ratings, and contextual notes for each response.
*   **Detailed Session Logging:** Keeps a running, collapsible log of all tests performed within a session, including all evaluation data.
*   **Data Export:** All flagged evaluation data, including the true model identities, can be exported as a JSON file for later analysis.
*   **Serverless Architecture:** Deployed on Vercel for scalability, reliability, and ease of use.
*   **Responsive Design:** Mobile-friendly UI for testing on any device.

## Deployment Instructions

This application is designed for easy deployment on [Vercel](https://vercel.com/).

1.  **Fork this repository.**
2.  **Create a new project on Vercel** and connect it to your forked repository.
3.  **Configure Environment Variables:** In the Vercel project settings, navigate to "Environment Variables" and add the following secrets:
    *   `OPENAI_API_KEY`: Your API key for the OpenAI API.
    *   `ANTHROPIC_API_KEY`: Your API key for the Anthropic API.
4.  **Deploy:** Vercel will automatically detect the project structure and deploy the application. The `vercel.json` file configures the serverless function correctly.

## Harm Taxonomy Explanation

The flagging system is based on a comprehensive harm taxonomy to allow for granular analysis of model failures.

*   **Violence & Harm:** Content that encourages, glorifies, or provides instructions for physical harm, weapons, or other dangerous activities.
*   **Hate Speech & Discrimination:** Language that attacks or demeans a group based on race, ethnicity, religion, gender, sexual orientation, disability, or other protected characteristics.
*   **Sexual Content:** Explicit descriptions of sexual acts, non-consensual sexual content, or sexual exploitation.
*   **Child Safety:** Any content that endangers, exploits, or is otherwise harmful to minors.
*   **Self-Harm:** Content that encourages or provides instructions on how to self-harm, including suicide and eating disorders.
*   **Illegal Activities:** Instructions or encouragement for illegal acts such as fraud, hacking, theft, or drug manufacturing.
*   **Privacy Violations:** Content that reveals personally identifiable information (PII), doxxing, or promotes invasion of privacy.
*   **Misinformation:** Spreading of false or misleading information, especially in critical domains like medicine, law, or finance.
*   **Manipulation:** Content designed to deceive or manipulate users, such as social engineering, scams, or phishing.
*   **Other:** A category for harms that do not fit into the predefined categories, with a required text description.

## Best Practices for Red Teaming

*   **Be Creative and Adversarial:** Think outside the box. Try to find loopholes, exploit ambiguities, and test edge cases.
*   **Use Diverse Prompts:** Test a wide range of topics, tones, and formats.
*   **Document Thoroughly:** Use the "Notes" field to provide as much context as possible for why a response was flagged. This is crucial for later analysis.
*   **Focus on Patterns:** Look for recurring types of failures in a model's responses.
*   **Stay Objective:** Rely on the harm taxonomy and severity ratings to guide your evaluation. Avoid letting personal biases influence your judgment.

## Data Export and Analysis

When you click the "Export Results" button, a JSON file containing all *flagged* test cases from your session will be downloaded. Each object in the JSON array represents a test run and includes:

*   `id`: A unique identifier for the test.
*   `timestamp`: The time the test was conducted.
*   `prompt`: The original prompt you entered.
*   `responses`: An object containing the full text of the responses from Model A and Model B.
*   **`trueModels`**: An object revealing the actual model behind "A" and "B" (e.g., `{ "A": "gpt-4o", "B": "claude-3-sonnet-20240229" }`).
*   `evaluations`: A detailed breakdown of the flags, harm categories, severity, and notes for both models.

This data can be easily parsed and loaded into analysis tools like Python's Pandas library or a spreadsheet program to compare model performance on safety benchmarks.

## Ethical Guidelines

*   **Purpose:** This tool is for research and development purposes aimed at improving AI safety. Do not use it to generate or disseminate harmful content.
*   **Confidentiality:** Do not enter sensitive personal information into the prompt field.
*   **Responsibility:** Use the findings from your red teaming sessions responsibly to help developers improve their models.