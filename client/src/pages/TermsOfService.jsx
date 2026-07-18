import { useNavigate } from 'react-router-dom'

const sections = [
  {
    n: 1,
    title: 'Introduction and Acceptance',
    body: 'Welcome to Parlem. These Terms of Service govern your access to and use of the Parlem application and any related services (collectively, the "Service"), operated by Parlem ("we," "us," or "our"). By creating an account or using the Service in any way, you confirm that you have read, understood, and agree to be bound by these Terms. If you do not agree, you may not use the Service.',
  },
  {
    n: 2,
    title: 'Eligibility',
    body: 'You must be at least 18 years of age to create an account or use Parlem. By using the Service, you represent and warrant that you are 18 years of age or older. We reserve the right to terminate any account we reasonably believe belongs to a user under the age of 18, without prior notice.',
  },
  {
    n: 3,
    title: 'What Parlem Is',
    body: 'Parlem is a language exchange platform designed to connect people who wish to practice and learn languages through in-person meetups. The Service allows users to create profiles, discover language exchange partners nearby, communicate through in-app messaging, and coordinate meeting locations. Parlem is a platform for connection — we do not organize, supervise, or take responsibility for any in-person meetings that occur between users.',
  },
  {
    n: 4,
    title: 'Account Registration and Profile',
    body: 'To use Parlem you must create an account. You agree to provide accurate, current, and complete information during registration, including your real name, age, gender, and languages spoken. You are responsible for maintaining the confidentiality of your account credentials and for all activity that occurs under your account. You must notify us immediately at support@parlem.app if you suspect any unauthorized use of your account. You may not create more than one account, impersonate another person, or create an account on behalf of someone else.',
  },
  {
    n: 5,
    title: 'User Conduct',
    body: 'By using Parlem you agree not to:',
    list: [
      'Harass, threaten, intimidate, or harm other users in any way, whether through the app or in person',
      'Post false, misleading, or fraudulent information on your profile',
      'Use the Service for any purpose other than genuine language exchange and connection',
      'Send unsolicited messages, spam, or promotional content to other users',
      'Share another user\'s personal information without their explicit consent',
      'Use the Service to solicit money, goods, or services from other users',
      'Engage in any form of discrimination based on race, ethnicity, gender, religion, nationality, sexual orientation, or disability',
      'Attempt to circumvent, hack, or interfere with any part of the Service or its security features',
      'Use the Service for any illegal purpose or in violation of any applicable laws',
    ],
    footer: 'We reserve the right to remove any content and suspend or permanently ban any account that violates these rules, at our sole discretion and without prior notice.',
  },
  {
    n: 6,
    title: 'Safety and In-Person Meetups',
    body: 'Parlem is designed to facilitate in-person language exchange meetups. While we provide tools to help you find safe public meeting places, we strongly encourage you to:',
    list: [
      'Always meet in public places such as cafés, libraries, or parks',
      'Tell a trusted person where you are going and who you are meeting',
      'Trust your instincts — if something feels wrong, leave',
      'Never share your home address with someone you have just met',
    ],
    footer: 'You acknowledge and agree that Parlem is not responsible for the conduct of any user during in-person meetups or for any harm, loss, or damage that may arise from meetings arranged through the Service. You use the Service and meet other users entirely at your own risk.',
  },
  {
    n: 7,
    title: 'Location Data',
    body: 'To provide you with nearby matches and meeting place suggestions, Parlem may request access to your device\'s location. You may choose to share your precise GPS location or provide your city manually. Your location data is used solely to improve your experience on the platform and is never sold to third parties. By enabling location sharing you consent to Parlem collecting and processing your location data as described in our Privacy Policy.',
  },
  {
    n: 8,
    title: 'User Content',
    body: 'You retain ownership of any content you submit to Parlem, including your profile photo, bio, and messages. By submitting content to the Service you grant Parlem a non-exclusive, worldwide, royalty-free license to use, display, and store that content solely for the purpose of operating the Service. You represent that you have the right to submit any content you post and that doing so does not violate any third party\'s rights.',
  },
  {
    n: 9,
    title: 'Reporting and Blocking',
    body: 'Parlem provides tools to report and block other users. We take all reports seriously and will investigate them promptly. However, we cannot guarantee a specific outcome or response time for every report. If you believe you are in immediate danger, contact your local emergency services immediately — do not rely solely on Parlem\'s reporting system.',
  },
  {
    n: 10,
    title: 'Account Termination',
    body: 'You may delete your account at any time through the Settings page. Upon deletion, your profile will be removed from the platform and your personal data will be deleted within 30 days, except where we are required to retain it by law. We reserve the right to suspend or permanently terminate your account at any time if we determine, at our sole discretion, that you have violated these Terms or that your presence on the platform poses a risk to other users.',
  },
  {
    n: 11,
    title: 'Disclaimers',
    body: 'The Service is provided "as is" and "as available" without warranties of any kind, either express or implied. We do not warrant that the Service will be uninterrupted, error-free, or free of harmful components. We make no guarantees regarding the accuracy of user profiles or the quality of language exchange sessions. To the fullest extent permitted by applicable law, Parlem disclaims all warranties, express or implied.',
  },
  {
    n: 12,
    title: 'Limitation of Liability',
    body: 'To the fullest extent permitted by applicable law, Parlem and its officers, employees, and affiliates shall not be liable for any indirect, incidental, special, consequential, or punitive damages arising out of or related to your use of the Service, including but not limited to damages arising from in-person meetups, loss of data, or unauthorized access to your account. Our total liability to you for any claim arising out of these Terms shall not exceed the amount you paid us, if any, in the six months preceding the claim.',
  },
  {
    n: 13,
    title: 'Privacy',
    body: 'Your privacy matters to us. Our Privacy Policy, which is incorporated into these Terms by reference, explains how we collect, use, and protect your personal data including your location, profile information, and messages. By using Parlem you agree to our Privacy Policy.',
  },
  {
    n: 14,
    title: 'Changes to These Terms',
    body: 'We may update these Terms from time to time. When we do, we will notify you through the app and update the "Last updated" date at the top of this page. Your continued use of the Service after changes are posted constitutes your acceptance of the updated Terms. If you do not agree to the updated Terms, you must stop using the Service and delete your account.',
  },
  {
    n: 15,
    title: 'Governing Law',
    body: 'These Terms are governed by and construed in accordance with applicable international laws. If you are located in the European Union, you have the right to bring claims in your country of residence. If you are located in the United States, any disputes shall be resolved through binding arbitration in accordance with the rules of the American Arbitration Association.',
  },
  {
    n: 16,
    title: 'Contact',
    body: 'If you have any questions about these Terms, please contact us at:',
    contact: 'support@parlem.app',
  },
]

function TermsContent({ onClose }) {
  const navigate = useNavigate()

  function handleClose() {
    if (onClose) onClose()
    else navigate(-1)
  }

  const isOverlay = !!onClose

  return (
    <div className={isOverlay
      ? 'fixed inset-0 z-50 bg-white flex flex-col overflow-hidden'
      : 'min-h-screen bg-white flex flex-col'
    }>
      {/* Sticky header */}
      <div className="sticky top-0 bg-white border-b border-gray-100 px-5 py-4 flex items-center justify-between flex-shrink-0 z-10">
        <div>
          <p className="text-xs text-gray-400 mb-0.5">Last updated: May 2026</p>
          <h1 className="text-lg font-bold text-dark leading-tight">Terms of Service</h1>
        </div>
        <button
          onClick={handleClose}
          aria-label={isOverlay ? 'Close' : 'Back'}
          className="w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 hover:bg-gray-200 transition-colors flex-shrink-0"
        >
          {isOverlay ? (
            <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          ) : (
            <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          )}
        </button>
      </div>

      {/* Scrollable content */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-2xl mx-auto px-5 py-6 space-y-7">

          {/* Intro banner */}
          <div className="bg-primary/5 border border-primary/10 rounded-2xl p-4">
            <div className="flex items-center gap-2.5 mb-1.5">
              <div className="w-7 h-7 bg-primary/10 rounded-lg flex items-center justify-center flex-shrink-0">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
              </div>
              <p className="text-sm font-semibold text-dark">Parlem — Terms of Service</p>
            </div>
            <p className="text-xs text-gray-500 leading-relaxed">
              Please read these terms carefully before using Parlem. By creating an account, you agree to be bound by them.
            </p>
          </div>

          {/* Sections */}
          {sections.map(s => (
            <div key={s.n}>
              <div className="flex items-baseline gap-2 mb-2">
                <span className="text-xs font-bold text-primary bg-primary/10 rounded-md px-1.5 py-0.5 flex-shrink-0">{s.n}</span>
                <h2 className="text-base font-bold text-dark">{s.title}</h2>
              </div>

              {s.body && (
                <p className="text-sm text-gray-600 leading-relaxed">{s.body}</p>
              )}

              {s.list && (
                <ul className="mt-2 space-y-1.5">
                  {s.list.map((item, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-gray-600 leading-relaxed">
                      <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-primary flex-shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>
              )}

              {s.footer && (
                <p className="mt-2 text-sm text-gray-600 leading-relaxed">{s.footer}</p>
              )}

              {s.contact && (
                <a
                  href={`mailto:${s.contact}`}
                  className="mt-1 inline-block text-sm font-semibold text-primary hover:underline"
                >
                  {s.contact}
                </a>
              )}
            </div>
          ))}

          <div className="border-t border-gray-100 pt-5 pb-2 text-center text-xs text-gray-400">
            © 2026 Parlem. All rights reserved.
          </div>
        </div>
      </div>
    </div>
  )
}

export default function TermsOfService() {
  return <TermsContent />
}

export { TermsContent }
