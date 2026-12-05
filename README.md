#### Remediated Link: https://wuzzfeedkemjar26-remediated.vercel.app/

# WuzzFeed Quiz: A BuzzFeed Parody

## Group 26

**Group Members:**
- Safina Amarani (2406415665)
- Soraya Azzizah Pahlevi (2406487001)

## About

WuzzFeed is a little parody of BuzzFeed quizzes that we created for our Computer Network Security final project.

The idea is simple: answer 9 questions and find out which one of our friends you're most like in terms of personality. There are 6 possible results: Finn, Raya, Nirmala, Joanna, Thalita, and Kallita.

Behind the fun personality quiz, WuzzFeed is also designed as a vulnerable website to explore two web security vulnerabilities from our group's given topics: Reflected XSS and Open Redirect.

## Features

- Personalized name input
- 9 personality quiz questions
- 6 possible personality results
- Share your quiz result
- Retake the quiz

## Website Flow

1. Enter your name.
2. Answer all 9 questions.
3. Find out which friend you're most like.
4. Share your result or take the quiz again.

## Security Scope

| Vulnerability | Related Feature |
| --- | --- |
| Reflected XSS | Name input and personalization |
| Open Redirect | Share Result and Retake Quiz |

## Repository Structure

This repository will contain two versions of WuzzFeed:

- `vulnerable/`: The original version for penetration testing.
- `remediated/`: The updated version with security fixes.
- `documentation/`: Testing report and supporting documentation.

Both versions will have the same design and quiz functionality, with differences in their security implementation.

## Tech Stack

- React
- Vite
- Node.js
- Express.js
- Figma

## Project Status

Both vulnerabilities have been tested, remediated, and verified. The vulnerable version remains available for local educational testing, while the remediated version is deployed online.

## Disclaimer

WuzzFeed is made for educational and entertainment purposes. All security testing is conducted in a controlled local environment, and the vulnerable version is not intended for public deployment.

This project is not affiliated with BuzzFeed.
