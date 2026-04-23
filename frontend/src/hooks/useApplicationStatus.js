import { useState, useEffect, useRef } from 'react';
import api from '../services/api';

/**
 * Hook to poll application status every 4 seconds.
 * Stops automatically on terminal states.
 */
export const useApplicationStatus = (applicationId) => {
    const [status, setStatus] = useState('uploading');
    const [error, setError] = useState(null);
    const pollInterval = useRef(null);

    const checkStatus = async () => {
        try {
            const { data } = await api.get(`/candidate/applications/${applicationId}/status`);
            const currentStatus = (data?.status || '').toLowerCase();
            setStatus(currentStatus);

            // Terminal states: applied, parsing_failed, error, rejected, selected
            if (['applied', 'parsing_failed', 'error', 'rejected', 'selected'].includes(currentStatus)) {
                if (pollInterval.current) {
                    clearInterval(pollInterval.current);
                    pollInterval.current = null;
                }
            }
        } catch (err) {
            setError(err.message || "Failed to fetch status");
            if (pollInterval.current) {
                clearInterval(pollInterval.current);
                pollInterval.current = null;
            }
        }
    };

    useEffect(() => {
        if (!applicationId) return;

        // Start polling
        pollInterval.current = setInterval(checkStatus, 4000);
        
        // Initial check
        checkStatus();

        return () => {
            if (pollInterval.current) {
                clearInterval(pollInterval.current);
            }
        };
    }, [applicationId]);

    return { status, error, refetch: checkStatus };
};
