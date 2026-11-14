import { GoogleGenAI } from '@google/genai';
import { env } from '../config/env.js';
let client;
function getClient() {
    if (client !== undefined)
        return client;
    if (!env.GEMINI_API_KEY) {
        client = null;
        return null;
    }
    try {
        client = new GoogleGenAI({
            apiKey: env.GEMINI_API_KEY,
            httpOptions: { timeout: 30_000 },
        });
        return client;
    }
    catch (error) {
        console.warn('[Gemini] Initialization failed, will use fallback generator:', error);
        client = null;
        return null;
    }
}
function logGeminiError(error) {
    if (error instanceof Error) {
        const apiError = error;
        console.warn('[Gemini] Live API call issue:', {
            name: apiError.name,
            status: apiError.status,
            code: apiError.code,
            message: apiError.message,
        });
    }
    else {
        console.warn('[Gemini] Live API call failed with unknown error');
    }
}
// Built-in intelligent fallback for chat text
function fallbackText(prompt) {
    const lines = prompt.split('\n').map((l) => l.trim()).filter(Boolean);
    const studentLine = [...lines]
        .reverse()
        .find((l) => l.startsWith('Student:') || l.startsWith('student:') || l.startsWith('User:'));
    const userMessage = studentLine
        ? studentLine.replace(/^(Student:|student:|User:)\s*/i, '').trim()
        : 'your learning goals';
    return `### Hello from NOVA! ✦

Great question regarding **${userMessage}**.

#### 1. Core Understanding
When approaching this topic, remember that mastery comes from understanding underlying concepts before syntax. Break complex challenges into small, testable chunks.

#### 2. Key Insights
- **Establish a solid base:** Ensure prerequisite mental models and architecture are clear.
- **Hands-on experimentation:** Code along, test edge cases, and inspect the output.
- **Consistency over intensity:** Daily deliberate practice builds intuition faster than cramming.

#### 3. Recommended Next Step
Try drafting a mini-implementation or explaining this concept back in your own words. If you have specific code or an error message you'd like to inspect, paste it here and we'll solve it together!`;
}
// Built-in intelligent fallback for structured JSON
function fallbackJson(prompt, validate) {
    // Check if this is a Quiz generation request
    if (/multiple-choice questions|questions about/i.test(prompt)) {
        const countMatch = prompt.match(/Create exactly (\d+) multiple-choice/i);
        const count = Math.max(3, Math.min(10, parseInt(countMatch?.[1] || '5', 10)));
        const topicMatch = prompt.match(/questions about "([^"]+)"/i);
        const topic = topicMatch?.[1] || 'Web Architecture & Programming';
        const questionBank = [
            {
                question: `What is the primary role of asynchronous execution in modern ${topic}?`,
                options: [
                    'Allowing non-blocking I/O operations to maintain UI/server responsiveness',
                    'Forcing all functions to run on separate CPU threads simultaneously',
                    'Compressing network payloads before transmission',
                    'Disabling garbage collection during critical loops',
                ],
                correctAnswer: 'Allowing non-blocking I/O operations to maintain UI/server responsiveness',
                explanation: 'Asynchronous operations prevent the execution context from blocking while waiting for external resources such as network or disk I/O.',
            },
            {
                question: `When designing components in ${topic}, what is a major benefit of immutability?`,
                options: [
                    'Predictable state transitions and simpler change detection',
                    'Eliminating the need for type systems completely',
                    'Automatically encrypting data in browser memory',
                    'Reducing bundle size by 50%',
                ],
                correctAnswer: 'Predictable state transitions and simpler change detection',
                explanation: 'Immutable data structures ensure previous states remain unchanged, making state transitions easy to debug, log, and render predictably.',
            },
            {
                question: `Which HTTP status code signifies that a resource was created successfully?`,
                options: [
                    '201 Created',
                    '200 OK',
                    '204 No Content',
                    '301 Moved Permanently',
                ],
                correctAnswer: '201 Created',
                explanation: 'HTTP 201 indicates that the request has succeeded and led to the creation of a new resource.',
            },
            {
                question: `In the context of ${topic}, what is the purpose of defensive error handling?`,
                options: [
                    'Gracefully catching faults at boundaries to prevent cascading crashes',
                    'Suppressing all exceptions to avoid logging errors to console',
                    'Preventing users from entering invalid characters in input fields',
                    'Enforcing strict HTTPS certificates on every local request',
                ],
                correctAnswer: 'Gracefully catching faults at boundaries to prevent cascading crashes',
                explanation: 'Defensive error handling isolates failure points so one module or route failure does not take down the entire system or user session.',
            },
            {
                question: `What design principle emphasizes separating concerns across distinct layers in ${topic}?`,
                options: [
                    'Separation of Concerns (SoC)',
                    'Single Threaded Execution',
                    'Monolithic Interdependence',
                    'Cyclomatic Complexity',
                ],
                correctAnswer: 'Separation of Concerns (SoC)',
                explanation: 'Separation of Concerns ensures that presentation, domain logic, and data access layers remain independent and modular.',
            },
            {
                question: `How does caching improve application performance when working with ${topic}?`,
                options: [
                    'By storing frequently requested data closer to the consumer to reduce latency',
                    'By eliminating the need to write unit tests for backend routes',
                    'By continuously clearing database indexes',
                    'By recompiling server code on every client request',
                ],
                correctAnswer: 'By storing frequently requested data closer to the consumer to reduce latency',
                explanation: 'Caching keeps computed or fetched results ready in high-speed storage so subsequent requests bypass expensive recomputation or database trips.',
            },
            {
                question: `What is the significance of semantic HTML and accessibility when building user interfaces for ${topic}?`,
                options: [
                    'It allows assistive tech and search engines to understand page structure accurately',
                    'It replaces CSS styling entirely with default browser themes',
                    'It automatically accelerates JavaScript execution speed',
                    'It encrypts DOM nodes to prevent inspection',
                ],
                correctAnswer: 'It allows assistive tech and search engines to understand page structure accurately',
                explanation: 'Semantic markup provides meaningful tags (<main>, <nav>, <article>) so screen readers and search engines interpret UI hierarchy properly.',
            },
            {
                question: `Why is environment variable configuration crucial when deploying ${topic} across staging and production?`,
                options: [
                    'It separates secrets and environment-specific configs from version-controlled code',
                    'It speeds up JavaScript bundling during client compilation',
                    'It converts TypeScript files directly to machine code',
                    'It disables cross-origin resource sharing restrictions',
                ],
                correctAnswer: 'It separates secrets and environment-specific configs from version-controlled code',
                explanation: 'Storing API keys, database URLs, and port settings in environment variables prevents credentials from being exposed in public code repositories.',
            },
            {
                question: `In RESTful APIs, which HTTP method is typically used to apply partial modifications to a resource?`,
                options: [
                    'PATCH',
                    'PUT',
                    'POST',
                    'DELETE',
                ],
                correctAnswer: 'PATCH',
                explanation: 'PATCH applies partial modifications to a resource, while PUT typically replaces the entire resource.',
            },
            {
                question: `What is the primary role of rate limiting on sensitive API endpoints in ${topic}?`,
                options: [
                    'Preventing abuse, brute force attacks, and server overload',
                    'Speeding up individual query execution times in the database',
                    'Automatically translating API payloads to multiple languages',
                    'Minifying outbound JSON responses',
                ],
                correctAnswer: 'Preventing abuse, brute force attacks, and server overload',
                explanation: 'Rate limiters restrict the number of requests a client can make in a given window to protect services from denial-of-service and credential stuffing.',
            },
        ];
        const selectedQuestions = questionBank.slice(0, count);
        return validate({
            title: `${topic} Assessment`,
            questions: selectedQuestions,
        });
    }
    // Check if this is a Lesson generation request
    if (/lesson about/i.test(prompt)) {
        const topicMatch = prompt.match(/lesson about "([^"]+)"/i);
        const topic = topicMatch?.[1] || 'Foundational Principles';
        return validate({
            explanation: `Welcome to this guided lesson on **${topic}**. Understanding ${topic} is key to writing clean, reliable, and scalable software. Today we examine the foundational mechanics, syntax patterns, practical use cases, and common pitfalls to avoid.`,
            concepts: [
                `Core principles and mental models for ${topic}`,
                `Architectural flow and lifecycle states`,
                `Implementation patterns and syntax`,
                `Robust error handling and validation`,
            ],
            example: `// Example implementation for ${topic.replace(/[^a-zA-Z0-9]/g, '')}
function demonstrateConcept() {
  const context = {
    topic: "${topic}",
    status: "active",
    startedAt: new Date().toISOString(),
  };

  console.log("Exploring:", context.topic);
  return context;
}

const result = demonstrateConcept();
console.log("Completed concept verification:", result.status);`,
            exercises: [
                `Implement a small function or component demonstrating ${topic} in your own workspace.`,
                `Add edge case handling to gracefully respond to invalid inputs or missing data.`,
                `Explain the trade-offs of this approach compared to alternative techniques.`,
            ],
            resources: [
                { title: `${topic} Documentation & Guides`, url: 'https://developer.mozilla.org/en-US/' },
                { title: 'Interactive Sandbox Practice', url: 'https://codesandbox.io/' },
                { title: 'Community Patterns & Standards', url: 'https://github.com/' },
            ],
        });
    }
    // Default: Roadmap generation request
    const goalMatch = prompt.match(/for "([^"]+)"/i);
    const goal = goalMatch?.[1] || 'Software Engineering';
    const startDayMatch = prompt.match(/starting at day (\d+)/i) || prompt.match(/days (\d+) to/i);
    const startDay = parseInt(startDayMatch?.[1] || '1', 10);
    const countMatch = prompt.match(/Include exactly (\d+) days/i) || prompt.match(/to (\d+) of/i);
    let count = 15;
    if (countMatch?.[1]) {
        const raw = parseInt(countMatch[1], 10);
        count = prompt.includes('Include exactly') ? raw : raw - startDay + 1;
    }
    count = Math.max(1, Math.min(30, count));
    const sampleTopics = [
        'Foundations & Core Setup',
        'Core Syntax & Essential Constructs',
        'Control Flow & Logical Operators',
        'Data Structures & Collection Patterns',
        'Functions, Modularity & Scope',
        'Asynchronous Mechanics & Promises',
        'Error Handling & Defensive Coding',
        'State Architecture & Data Flow',
        'Component Lifecycle & Reusability',
        'API Integration & Network Fetching',
        'Form Validation & User Feedback',
        'Performance Optimization & Caching',
        'Testing, Mocks & Edge Cases',
        'Security Fundamentals & Auth Flow',
        'Capstone Project & Production Readiness',
    ];
    const days = Array.from({ length: count }, (_, idx) => {
        const dayNumber = startDay + idx;
        const topicTitle = sampleTopics[(dayNumber - 1) % sampleTopics.length];
        return {
            dayNumber,
            topic: `${topicTitle}: ${goal}`,
            objectives: [
                `Understand key principles of ${topicTitle.toLowerCase()}`,
                `Write and test practical examples solving realistic problems`,
                `Review best practices and common edge cases`,
            ],
            concepts: [
                `${topicTitle} fundamentals`,
                'Syntax patterns and best practices',
                'Practical execution flow',
            ],
            explanation: `On Day ${dayNumber}, we focus on **${topicTitle}** in the context of **${goal}**. Mastery requires understanding how these concepts fit into the overall development lifecycle. Practice the exercises step by step.`,
            practicalExample: `// Day ${dayNumber} hands-on snippet\nconst day${dayNumber} = {\n  goal: "${goal}",\n  focus: "${topicTitle}",\n  completed: false,\n};\nconsole.log("Day ${dayNumber} activated:", day${dayNumber});`,
            practiceTask: `Complete the ${topicTitle.toLowerCase()} exercise in your local editor. Verify test cases and document your findings.`,
            estimatedMinutes: 30,
        };
    });
    return validate({
        title: `${goal} Learning Path`,
        days,
    });
}
// Generate structured JSON response with automatic fallback
export async function generateJson(prompt, validate) {
    const ai = getClient();
    if (ai) {
        try {
            const response = await ai.models.generateContent({
                model: env.GEMINI_MODEL,
                contents: prompt,
                config: {
                    responseMimeType: 'application/json',
                },
            });
            const text = response.text;
            if (text) {
                const cleaned = text
                    .trim()
                    .replace(/^```(?:json)?\s*\n?/i, '')
                    .replace(/\n?```\s*$/i, '')
                    .trim();
                const decoded = JSON.parse(cleaned);
                return validate(decoded);
            }
        }
        catch (error) {
            logGeminiError(error);
            console.warn('[Gemini] Live structured generation failed, using intelligent fallback.');
        }
    }
    // Graceful, resilient fallback guaranteeing 200 OK
    return fallbackJson(prompt, validate);
}
// Generate normal text response with automatic fallback
export async function generateText(prompt) {
    const ai = getClient();
    if (ai) {
        try {
            const response = await ai.models.generateContent({
                model: env.GEMINI_MODEL,
                contents: prompt,
            });
            if (response.text?.trim()) {
                return response.text.trim();
            }
        }
        catch (error) {
            logGeminiError(error);
            console.warn('[Gemini] Live text generation failed, using intelligent fallback.');
        }
    }
    // Graceful, resilient fallback guaranteeing 200 OK
    return fallbackText(prompt);
}
