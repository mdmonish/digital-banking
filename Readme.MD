# About the Project
  - It is a banking application.
  - Users can log in by passing a username and pin.
  - Displaying of transaction movements, with a "Show" filter (last 10 transactions, current month, last month, last 3 / 6 / 12 months, all) and a "Type" filter (money in / out, sent, received, loan, interest, deposit, withdrawal). The statement is always newest first. The In / Out / Interest totals follow the selected period.
  - Dashboard: dark green brand header band (`media/bankist-dashboard-band.jpg`) behind the top bar and balance; its height adapts to the layout.
  - Login screen: looping background video (`media/bankist-login-bg.mp4`) on the green brand panel. It loads only on screens wider than 900px, pauses on the dashboard, and stays off for users who prefer reduced motion.
  - Download PDF: exports the statement for the selected "Show" + "Type" filters as an A4 PDF (account details, opening / closing balance, money in / out, running balance, multi-page with balance carried forward). Built with jsPDF; jsPDF, the Poppins font and the logo are bundled in `vendor/` so it works offline.
  - Each statement line shows its type (Deposit, Withdrawal, Sent, Received, Loan, Interest) and who the transfer was with.
  - Validations: you can't send more than your current balance; on any error the typed values stay in the form and the wrong field is highlighted.
  - Applying for a loan.
  - Transfer the amount to other users.
  - Account directory popup (top bar button or "Find a user" in Transfer): lists the active accounts you can pay, excluding yourself, with search and one-click "Send money". Shows 4 at a time and scrolls for the rest.
  - Closing an account marks it as closed (it can no longer sign in or receive money).


# Login credentials
  - Rules: username at least 4 characters; PIN is 4 digits, not a sequence (1234 / 4321) and no digit more than twice.
  - User1={username:'jonas',pin:4829}
  - User2={username:'jessica',pin:7316}
  - User3={username:'steven',pin:5092}
  - User4={username:'sarah',pin:6481}
  - User5={username:'rahul',pin:3157}
  - User6={username:'priya',pin:8264}
  - User7={username:'arjun',pin:1973}
  - Or click **Continue as guest** for a sandbox account (resets every time).

# Demo
  - This is a link to the application [live demo](https://bankist-market.netlify.app/)
