import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import Button from './Button';

export default function WelcomeBanner() {
  const { user } = useAuth();
  const [step, setStep] = useState(1);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (user) {
      const onboarded = localStorage.getItem(`onboarded_${user.id}`);
      if (!onboarded) {
        setIsVisible(true);
      }
    }
  }, [user]);

  if (!isVisible || !user) return null;

  const handleClose = () => {
    localStorage.setItem(`onboarded_${user.id}`, 'true');
    setIsVisible(false);
  };

  const roleInfo = {
    admin: {
      welcome: "You have full control of the platform. Manage users, jobs, and monitor everything.",
      emoji: "🔧",
      steps: [
        { title: "User Management", desc: "Go to User Management to approve HR accounts" },
        { title: "Post Jobs", desc: "Post job openings from Job Postings" },
        { title: "Audit Logs", desc: "Monitor activity in Audit Logs" }
      ]
    },
    hr: {
      welcome: "Start by posting a job opening and reviewing incoming candidates.",
      emoji: "👔",
      steps: [
        { title: "Post a Job", desc: "Create your first job posting" },
        { title: "Review Candidates", desc: "Review candidates who apply" },
        { title: "Schedule Interviews", desc: "Schedule interviews for shortlisted candidates" }
      ]
    },
    candidate: {
      welcome: "Upload your resume and start applying to open positions.",
      emoji: "👤",
      steps: [
        { title: "Complete Profile", desc: "Complete your profile with phone number" },
        { title: "Upload Resume", desc: "Upload your resume (PDF, max 5MB)" },
        { title: "Browse Jobs", desc: "Browse and apply to open positions" }
      ]
    },
    employee: {
      welcome: "View your payslip, apply for leave, and manage your profile.",
      emoji: "👷",
      steps: [
        { title: "Employee Profile", desc: "View your employee profile and salary" },
        { title: "Apply for Leave", desc: "Apply for leave from the Leave section" },
        { title: "Check Payslip", desc: "Check your monthly payslip" }
      ]
    }
  };

  const info = roleInfo[user.role] || roleInfo.candidate;

  return (
    <div style={{
      position: 'fixed',
      top: 0, left: 0, right: 0, bottom: 0,
      background: 'rgba(15, 23, 42, 0.8)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 10000,
      padding: '20px'
    }}>
      <div style={{
        width: '100%',
        maxWidth: '600px',
        background: 'white',
        borderRadius: '16px',
        padding: '40px',
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
        position: 'relative',
        textAlign: 'center'
      }}>
        {step === 1 && (
          <div className="page-enter">
            <div style={{ fontSize: '64px', marginBottom: '24px' }}>{info.emoji}</div>
            <h2 style={{ fontSize: '24px', fontWeight: '800', color: '#0F172A', marginBottom: '12px' }}>
              Welcome to HR Platform, {user.full_name}!
            </h2>
            <p style={{ fontSize: '16px', color: '#64748B', lineHeight: '1.6', marginBottom: '32px' }}>
              {info.welcome}
            </p>
            <Button onClick={() => setStep(2)} style={{ width: '200px', margin: '0 auto' }}>Next →</Button>
          </div>
        )}

        {step === 2 && (
          <div className="page-enter">
            <h2 style={{ fontSize: '24px', fontWeight: '800', color: '#0F172A', marginBottom: '32px' }}>
              Here's what you can do
            </h2>
            <div style={{ textAlign: 'left', display: 'flex', flexDirection: 'column', gap: '24px', marginBottom: '40px' }}>
              {info.steps.map((s, i) => (
                <div key={i} style={{ display: 'flex', gap: '16px', alignItems: 'flex-start' }}>
                  <div style={{
                    width: '32px', height: '32px', borderRadius: '50%', background: '#1E40AF',
                    color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontWeight: '700', flexShrink: 0
                  }}>{i + 1}</div>
                  <div>
                    <div style={{ fontWeight: '700', color: '#0F172A', marginBottom: '4px' }}>{s.title}</div>
                    <div style={{ fontSize: '14px', color: '#64748B' }}>{s.desc}</div>
                  </div>
                </div>
              ))}
            </div>
            <Button onClick={() => setStep(3)} style={{ width: '200px', margin: '0 auto' }}>Next →</Button>
          </div>
        )}

        {step === 3 && (
          <div className="page-enter">
            <div style={{ fontSize: '64px', marginBottom: '24px' }}>✨</div>
            <h2 style={{ fontSize: '24px', fontWeight: '800', color: '#0F172A', marginBottom: '12px' }}>
              You're all set!
            </h2>
            <p style={{ fontSize: '16px', color: '#64748B', lineHeight: '1.6', marginBottom: '32px' }}>
              Explore the platform and let us know if you need any help.
            </p>
            <Button onClick={handleClose} style={{ width: '200px', margin: '0 auto' }}>Start Exploring</Button>
          </div>
        )}

        <div style={{ marginTop: '32px', display: 'flex', justifyContent: 'center', gap: '8px' }}>
          {[1, 2, 3].map(s => (
            <div key={s} style={{
              width: '8px', height: '8px', borderRadius: '50%',
              background: s === step ? '#1E40AF' : '#E2E8F0',
              transition: 'background 0.3s'
            }}></div>
          ))}
        </div>

        <button 
          onClick={handleClose}
          style={{
            position: 'absolute', top: '24px', right: '24px',
            background: 'none', border: 'none', color: '#94A3B8',
            fontSize: '12px', fontWeight: '600', cursor: 'pointer',
            textDecoration: 'underline'
          }}
        >Skip tour</button>
      </div>
    </div>
  );
}
