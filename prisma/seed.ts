import { db } from '../src/lib/db'

const KB_ARTICLES = [
  {
    title: 'Password Reset Procedure',
    category: 'PASSWORD_RESET',
    content: `## Password Reset Procedure

1. Verify the user's identity using security questions
2. Navigate to Admin Portal → User Management
3. Search for the user by username or email
4. Click "Reset Password"
5. Generate a temporary password
6. Instruct the user to change it on first login
7. Document the reset in the ticket

**Important**: Never send passwords via email. Use the secure messaging system.

**SLA Target**: 15 minutes for standard users, 5 minutes for executives.`,
    keywords: 'password, reset, forgot password, locked out, change password, login',
    difficulty: 1,
  },
  {
    title: 'Printer Troubleshooting Guide',
    category: 'PRINTER_ISSUE',
    content: `## Printer Troubleshooting

### Step 1: Basic Checks
- Confirm printer is powered on
- Check paper tray is not empty
- Verify ink/toner levels
- Check for paper jams

### Step 2: Connection Issues
- Verify network cable is connected
- Ping the printer IP from the user's computer
- Check if other users can print to the same printer
- Restart the print spooler service

### Step 3: Driver Issues
- Confirm correct driver is installed
- Try removing and re-adding the printer
- Check for driver updates on the vendor website

### Step 4: Network Printer Setup
- Go to Settings → Printers → Add Printer
- Select "Network Printer"
- Enter the printer IP address
- Select the correct driver from the list

**Escalate to**: Network Support if the printer is unreachable on the network.`,
    keywords: 'printer, printing, paper jam, not printing, print queue, spooler, toner',
    difficulty: 1,
  },
  {
    title: 'Login Failure Troubleshooting',
    category: 'LOGIN_FAILURE',
    content: `## Login Failure Troubleshooting

### Common Causes
1. **Incorrect password** — Reset password if needed
2. **Account locked** — Unlock via Admin Portal
3. **Caps Lock enabled** — Ask user to check
4. **Expired password** — Force password change
5. **Account disabled** — Check with HR/Manager
6. **MFA issues** — Reset MFA token

### Resolution Steps
1. Ask the user for the exact error message
2. Check account status in Active Directory
3. If locked, unlock the account
4. If expired, reset the password
5. If MFA issue, verify their registered device
6. Test login after resolution

**Escalate to**: Systems Administrator if the issue affects multiple users or appears to be a domain controller problem.`,
    keywords: 'login, sign in, cannot login, locked out, authentication, access denied, MFA',
    difficulty: 2,
  },
  {
    title: 'Network Outage Response Procedure',
    category: 'NETWORK_OUTAGE',
    content: `## Network Outage Response

### Severity Assessment
- **Single user**: Check local cable, Wi-Fi, and network settings
- **Department**: Check switch and access point in that area
- **Building**: Check core switch and router
- **Company-wide**: Activate emergency protocol, escalate immediately

### Diagnostic Steps
1. Ping gateway from affected machine
2. Check if DHCP is assigning addresses
3. Verify DNS resolution is working
4. Check for recent network changes
5. Review network monitoring dashboards

### Communication
- Post status update on the company portal
- Notify affected department managers
- Provide estimated resolution time
- Update every 15 minutes during outage

**Escalate to**: Network Support immediately for any multi-user outage.

**SLA Target**: 10 minutes response for company-wide outages.`,
    keywords: 'network, internet, wifi, LAN, down, outage, no connection, offline, DNS, DHCP',
    difficulty: 3,
  },
  {
    title: 'Email Troubleshooting Guide',
    category: 'EMAIL_PROBLEM',
    content: `## Email Troubleshooting

### Common Issues
1. **Cannot send/receive** — Check server connectivity and mailbox quota
2. **Emails going to spam** — Review spam filter rules
3. **Outlook not syncing** — Restart Outlook, check cache mode
4. **Attachment too large** — Suggest cloud sharing link
5. **Shared mailbox access** — Verify permissions in Exchange Admin

### Steps
1. Confirm the exact error message
2. Check if webmail works (Outlook Web Access)
3. Verify mailbox size is not over quota
4. Check Outlook connection status (bottom right)
5. Try creating a new Outlook profile
6. Check Exchange server health dashboard

**Escalate to**: Systems Administrator for server-side email issues or if multiple users are affected.`,
    keywords: 'email, outlook, mail, exchange, inbox, send, receive, spam, attachment, shared mailbox',
    difficulty: 2,
  },
  {
    title: 'Software Crash Resolution',
    category: 'SOFTWARE_CRASH',
    content: `## Software Crash Resolution

### Immediate Steps
1. Ask the user what they were doing when it crashed
2. Check if the issue is reproducible
3. Look for error messages in Event Viewer
4. Check if other applications are affected

### Common Fixes
- **Clear application cache/temp files**
- **Update the software to latest version**
- **Run as Administrator**
- **Disable conflicting add-ins/plugins**
- **Repair installation via Control Panel**
- **Check for Windows updates**

### Data Recovery
- Check for auto-saved files
- Look in temp folders for recovery files
- Verify backup exists if data was lost

**Escalate to**: First Level Support if the issue persists after basic troubleshooting.`,
    keywords: 'crash, freeze, not responding, error, blue screen, BSOD, application error, crash report',
    difficulty: 2,
  },
  {
    title: 'Slow Computer Performance',
    category: 'SLOW_COMPUTER',
    content: `## Slow Computer Troubleshooting

### Quick Checks
1. Open Task Manager → check CPU, Memory, Disk usage
2. Identify resource-heavy processes
3. Check available disk space (need >10% free)
4. Verify antivirus scan is not running
5. Check startup programs

### Common Causes
- Too many startup programs
- Disk nearly full
- Malware infection
- Insufficient RAM for workload
- Failing hard drive
- Windows updates installing

### Resolution
1. Disable unnecessary startup programs
2. Free up disk space (Disk Cleanup)
3. Run malware scan
4. Check for pending Windows updates
5. Consider RAM upgrade if consistently >80% usage
6. Run disk health check (chkdsk /f)

**Escalate to**: Systems Administrator if hardware failure is suspected.`,
    keywords: 'slow, performance, lag, freezing, CPU, memory, disk, RAM, unresponsive',
    difficulty: 1,
  },
  {
    title: 'VPN Connection Troubleshooting',
    category: 'VPN_ISSUE',
    content: `## VPN Troubleshooting

### Common Issues
1. **Cannot connect** — Check credentials and server address
2. **Connection drops** — Check network stability
3. **Slow performance** — Check bandwidth, try different server
4. **Error 691** — Invalid credentials
5. **Error 800** — Server unreachable

### Steps
1. Verify VPN client is up to date
2. Confirm internet connection works without VPN
3. Try an alternative VPN server
4. Clear VPN client cache
5. Restart the VPN service
6. Check firewall is not blocking VPN traffic

### Remote Access Policy
- VPN access requires manager approval
- MFA must be enabled for VPN
- Maximum 2 concurrent connections per user

**Escalate to**: Network Support for server-side VPN issues.`,
    keywords: 'VPN, remote, tunnel, connect, remote access, working from home, WFH',
    difficulty: 2,
  },
  {
    title: 'Security Incident Response',
    category: 'SECURITY_CONCERN',
    content: `## Security Incident Response

### ⚠️ CRITICAL: Follow this procedure exactly

### If a user reports a security concern:
1. **Do NOT attempt to fix the issue yourself**
2. Document exactly what the user reports
3. Ask: What happened? When? What did they click/open?
4. Isolate the affected machine if instructed
5. **Escalate IMMEDIATELY** to the Security team

### Phishing Email
- Do NOT click any links in the email
- Forward the email to security@techguard.com
- Delete the email from inbox
- Run a full malware scan

### Suspected Data Breach
- Document everything
- Do not access or modify any affected files
- Escalate to Escalation Specialist immediately
- Notify your manager

### Key Questions
- Did you click any links or open attachments?
- Did you enter any credentials?
- Is this affecting other users?
- When did you first notice the issue?

**SLA Target**: 5 minutes response for ANY security concern.`,
    keywords: 'security, phishing, breach, malware, virus, suspicious, hack, data leak, incident',
    difficulty: 3,
  },
  {
    title: 'Hardware Failure Assessment',
    category: 'HARDWARE_FAILURE',
    content: `## Hardware Failure Assessment

### Diagnostic Steps
1. Identify the failing component (monitor, keyboard, mouse, hard drive, etc.)
2. Check if the device is under warranty
3. Look for error codes or beep codes
4. Check Device Manager for driver issues
5. Test with known-working replacement

### Common Hardware Issues
- **No power**: Check cable, outlet, power supply
- **Blue screen**: Check RAM, hard drive, drivers
- **Strange noises**: Likely hard drive or fan failure
- **Overheating**: Clean vents, check fan operation
- **Display issues**: Try different cable, monitor, or port

### Warranty Check
1. Find the asset tag on the device
2. Look up in the Asset Management system
3. Check warranty status and expiry date
4. If under warranty: log a vendor support ticket
5. If out of warranty: arrange for replacement

**Escalate to**: Systems Administrator for server hardware or critical infrastructure.`,
    keywords: 'hardware, broken, not working, physical, monitor, keyboard, mouse, hard drive, fan, BSOD',
    difficulty: 2,
  },
  {
    title: 'Internet Connectivity Troubleshooting',
    category: 'INTERNET_CONNECTIVITY',
    content: `## Internet Connectivity Troubleshooting

### Quick Checks
1. Can other websites be accessed? (Try google.com, cnn.com)
2. Is the internal network accessible? (Intranet, shared drives)
3. Check if the issue affects one user or multiple users
4. Is Wi-Fi or wired connection being used?

### Single User - No Internet
1. Check network cable is connected (wired)
2. Disconnect and reconnect to Wi-Fi
3. Run: \`ping 8.8.8.8\` (tests basic connectivity)
4. Run: \`nslookup google.com\` (tests DNS)
5. Flush DNS: \`ipconfig /flushdns\`
6. Reset network adapter
7. Check proxy settings

### Multiple Users - No Internet
1. Check the company firewall/proxy
2. Verify ISP connection is active
3. Check router and switch status
4. Contact ISP if external line is down

### Internal Works, External Doesn't
- Likely a DNS, proxy, or firewall issue
- Check proxy settings in browser
- Verify DNS server configuration
- Check firewall rules

**Escalate to**: Network Support for any multi-user internet outage.`,
    keywords: 'internet, web, browser, online, connectivity, DNS, proxy, firewall, website, external',
    difficulty: 2,
  },
  {
    title: 'Missing Files Recovery Guide',
    category: 'MISSING_FILES',
    content: `## Missing Files Recovery Guide

### Immediate Steps
1. **Stay calm** — files are often recoverable
2. Ask the user: When did they last see the files?
3. Check the Recycle Bin first
4. Search for the files using Windows Search
5. Check if files were moved accidentally

### Common Causes
- **Accidental deletion**: Check Recycle Bin
- **Moved to another folder**: Search by file name
- **Network drive disconnection**: Reconnect the drive
- **Sync issues**: Check OneDrive/SharePoint sync status
- **Permission changes**: Verify user has access
- **Ransomware**: Look for encrypted file extensions

### Recovery Options
1. **Recycle Bin**: Right-click → Restore
2. **Previous Versions**: Right-click folder → Properties → Previous Versions
3. **File History**: Check backup drive
4. **Shadow Copy**: Use vssadmin command
5. **Backup System**: Check company backup for the files

### Prevention
- Remind users to save to network drives (backed up)
- Enable File History on workstations
- Regular backup verification

**Escalate to**: Systems Administrator if files are missing from a network drive or if ransomware is suspected.`,
    keywords: 'missing, files, deleted, lost, recovery, restore, recycle bin, backup, shadow copy, data loss',
    difficulty: 2,
  },
  {
    title: 'Software License Management',
    category: 'SOFTWARE_LICENSE',
    content: `## Software License Management

### Common Issues
1. **License expired**: Renewal needed
2. **No available seats**: All licenses in use
3. **Wrong license type**: Need different edition
4. **Activation failed**: Check license key

### Resolution Steps
1. Check the Software License Management portal
2. Verify current license status and seat count
3. If expired: Submit license renewal request to IT Manager
4. If no seats: Check if any can be reclaimed from inactive users
5. If new license needed: Submit procurement request

### License Audit Process
1. Run license audit report quarterly
2. Identify unused installations
3. Reclaim licenses from departed employees
4. Update license inventory
5. Plan for upcoming renewals

### Key Software License Pools
- Microsoft Office 365: Managed via Admin Center
- Adobe Creative Cloud: Managed via Admin Console
- Autodesk: Managed via Account Portal
- Specialty software: Check with department owner

**SLA Target**: 4 hours for license reassignment, 2 business days for new procurement.`,
    keywords: 'license, software, expired, activation, subscription, Adobe, Office, procurement, renewal',
    difficulty: 1,
  },
  {
    title: 'New Account Setup Procedure',
    category: 'ACCOUNT_SETUP',
    content: `## New Account Setup Procedure

### Prerequisites
1. Verify HR has submitted the new hire request
2. Confirm manager approval is on file
3. Check start date and department
4. Identify required systems and access levels

### Account Creation Steps
1. **Active Directory**: Create user account
   - Username format: firstname.lastname
   - Set temporary password
   - Assign to appropriate security groups
2. **Email**: Create mailbox (Office 365)
   - Set email alias if needed
   - Configure forwarding if requested
3. **VPN**: Enable remote access if approved
4. **Department Systems**: Grant access to:
   - Shared drives
   - Department-specific applications
   - Printers
5. **Hardware**: Assign and configure workstation

### Access Levels by Role
- **Standard**: Email, intranet, shared drives
- **Manager**: + reports access, approval workflows
- **Executive**: + VPN priority, admin tools
- **IT Staff**: + admin consoles, elevated access

### Verification Checklist
- [ ] User can log in to Windows
- [ ] Email is working
- [ ] Shared drives are accessible
- [ ] VPN connects (if applicable)
- [ ] Department applications work
- [ ] Printer is mapped

**SLA Target**: Accounts must be ready before the employee's start date.`,
    keywords: 'account, setup, new user, onboarding, new hire, create account, access, Active Directory, email',
    difficulty: 1,
  },
]

async function main() {
  console.log('🌱 Seeding database...')

  // Clear existing data (order matters due to foreign keys)
  await db.ticketAction.deleteMany()
  await db.ticketMessage.deleteMany()
  await db.ticket.deleteMany()
  await db.score.deleteMany()
  await db.gameSession.deleteMany()
  await db.player.deleteMany()
  await db.room.deleteMany()
  await db.knowledgeBaseArticle.deleteMany()

  // Seed knowledge base articles
  for (const article of KB_ARTICLES) {
    await db.knowledgeBaseArticle.create({ data: article })
  }
  console.log(`✅ Inserted ${KB_ARTICLES.length} knowledge base articles`)

  console.log('🎉 Seeding complete!')
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await db.$disconnect()
  })
