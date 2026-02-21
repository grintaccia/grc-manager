import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { OnboardingStatus } from '@/types';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { OnboardingWizard } from '../onboarding/OnboardingWizard';

export function Layout() {
    const [wizardDismissed, setWizardDismissed] = useState(false);

    const { data: onboardingStatus } = useQuery({
        queryKey: ['onboarding-status'],
        queryFn: async () => {
            const res = await api.get<OnboardingStatus>('/onboarding/status');
            return res.data;
        },
        staleTime: 5 * 60 * 1000, // Cache for 5 minutes
    });

    const showWizard =
        onboardingStatus &&
        !onboardingStatus.completed &&
        !wizardDismissed;

    return (
        <div className="flex h-screen bg-background">
            <Sidebar />
            <div className="flex flex-1 flex-col overflow-hidden">
                <Header />
                <main className="flex-1 overflow-y-auto p-6 bg-secondary/10">
                    <Outlet />
                </main>
            </div>
            {showWizard && (
                <OnboardingWizard
                    onComplete={() => setWizardDismissed(true)}
                    initialData={onboardingStatus.data}
                />
            )}
        </div>
    );
}
