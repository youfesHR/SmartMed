'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronRight, ChevronLeft, Check, User, Image as ImageIcon, MessageSquare } from 'lucide-react';
import { useToast } from '@/components/ui/Toast';

interface ProfileData {
    nationality: string;
    phone: string;
    dob: string;
    gender: string;
    profilePicture: File | null;
    chatbotTone: string;
    chatbotResponseLength: string;
    chatbotLanguage: string;
    voiceEnabled: boolean;
    medicalTerms: boolean;
}

export default function ProfileSetupPage() {
    const router = useRouter();
    const toast = useToast();
    const [currentStep, setCurrentStep] = useState(1);
    const [loading, setLoading] = useState(false);
    const [profileData, setProfileData] = useState<ProfileData>({
        nationality: '',
        phone: '',
        dob: '',
        gender: '',
        profilePicture: null,
        chatbotTone: 'friendly',
        chatbotResponseLength: 'medium',
        chatbotLanguage: 'en',
        voiceEnabled: true,
        medicalTerms: false,
    });
    const [previewUrl, setPreviewUrl] = useState<string>('');

    const totalSteps = 3;

    const handleNext = () => {
        if (currentStep < totalSteps) {
            setCurrentStep(currentStep + 1);
        }
    };

    const handleBack = () => {
        if (currentStep > 1) {
            setCurrentStep(currentStep - 1);
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            if (file.size > 5 * 1024 * 1024) {
                toast.error('File size must be less than 5MB');
                return;
            }
            if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
                toast.error('Only JPG, PNG, and WebP images are allowed');
                return;
            }
            setProfileData({ ...profileData, profilePicture: file });
            setPreviewUrl(URL.createObjectURL(file));
        }
    };

    const handleComplete = async () => {
        setLoading(true);
        try {
            // Upload profile picture if exists
            let profilePicturePath = '';
            if (profileData.profilePicture) {
                const formData = new FormData();
                formData.append('file', profileData.profilePicture);

                const uploadRes = await fetch('/api/upload/profile-picture', {
                    method: 'POST',
                    body: formData,
                });

                if (uploadRes.ok) {
                    const uploadData = await uploadRes.json();
                    profilePicturePath = uploadData.path;
                }
            }

            // Save profile completion data
            const res = await fetch('/api/profile/complete', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    nationality: profileData.nationality,
                    phone: profileData.phone,
                    dob: profileData.dob,
                    gender: profileData.gender,
                    profilePicture: profilePicturePath,
                    chatbotSettings: {
                        tone: profileData.chatbotTone,
                        responseLength: profileData.chatbotResponseLength,
                        language: profileData.chatbotLanguage,
                        voiceEnabled: profileData.voiceEnabled,
                        medicalTerms: profileData.medicalTerms,
                    },
                }),
            });

            if (res.ok) {
                toast.success('Profile completed successfully!');
                router.push('/dashboard');
            } else {
                const data = await res.json();
                toast.error(data.error || 'Failed to complete profile');
            }
        } catch (error) {
            console.error(error);
            toast.error('Network error');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full p-8">
                {/* Progress Bar */}
                <div className="mb-8">
                    <div className="flex justify-between items-center mb-4">
                        {[1, 2, 3].map((step) => (
                            <div key={step} className="flex items-center">
                                <div
                                    className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold ${step < currentStep
                                            ? 'bg-green-500 text-white'
                                            : step === currentStep
                                                ? 'bg-blue-600 text-white'
                                                : 'bg-gray-200 text-gray-500'
                                        }`}
                                >
                                    {step < currentStep ? <Check size={20} /> : step}
                                </div>
                                {step < totalSteps && (
                                    <div
                                        className={`h-1 w-24 mx-2 ${step < currentStep ? 'bg-green-500' : 'bg-gray-200'
                                            }`}
                                    />
                                )}
                            </div>
                        ))}
                    </div>
                    <p className="text-center text-gray-600 text-sm">
                        Step {currentStep} of {totalSteps}
                    </p>
                </div>

                {/* Step Content */}
                <div className="min-h-[400px]">
                    {/* Step 1: Personal Details */}
                    {currentStep === 1 && (
                        <div className="space-y-6">
                            <div className="flex items-center gap-3 mb-6">
                                <User className="text-blue-600" size={28} />
                                <h2 className="text-2xl font-bold text-gray-800">Personal Details</h2>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Nationality
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                        value={profileData.nationality}
                                        onChange={(e) =>
                                            setProfileData({ ...profileData, nationality: e.target.value })
                                        }
                                        placeholder="e.g., Tunisian"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Phone Number
                                    </label>
                                    <input
                                        type="tel"
                                        required
                                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                        value={profileData.phone}
                                        onChange={(e) =>
                                            setProfileData({ ...profileData, phone: e.target.value })
                                        }
                                        placeholder="+216 XX XXX XXX"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Date of Birth
                                    </label>
                                    <input
                                        type="date"
                                        required
                                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                        value={profileData.dob}
                                        onChange={(e) =>
                                            setProfileData({ ...profileData, dob: e.target.value })
                                        }
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Gender
                                    </label>
                                    <select
                                        required
                                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                        value={profileData.gender}
                                        onChange={(e) =>
                                            setProfileData({ ...profileData, gender: e.target.value })
                                        }
                                    >
                                        <option value="">Select...</option>
                                        <option value="male">Male</option>
                                        <option value="female">Female</option>
                                        <option value="other">Other</option>
                                    </select>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Step 2: Profile Picture */}
                    {currentStep === 2 && (
                        <div className="space-y-6">
                            <div className="flex items-center gap-3 mb-6">
                                <ImageIcon className="text-blue-600" size={28} />
                                <h2 className="text-2xl font-bold text-gray-800">Profile Picture</h2>
                            </div>

                            <div className="flex flex-col items-center">
                                {previewUrl ? (
                                    <img
                                        src={previewUrl}
                                        alt="Preview"
                                        className="w-40 h-40 rounded-full object-cover mb-6 border-4 border-blue-100"
                                    />
                                ) : (
                                    <div className="w-40 h-40 rounded-full bg-gray-200 flex items-center justify-center mb-6 border-4 border-gray-300">
                                        <User size={60} className="text-gray-400" />
                                    </div>
                                )}

                                <label className="cursor-pointer bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors">
                                    <input
                                        type="file"
                                        accept="image/jpeg,image/png,image/webp"
                                        onChange={handleFileChange}
                                        className="hidden"
                                    />
                                    Choose Photo
                                </label>

                                <p className="text-sm text-gray-500 mt-4">
                                    JPG, PNG, or WebP • Max 5MB
                                </p>

                                <button
                                    onClick={() => {
                                        setProfileData({ ...profileData, profilePicture: null });
                                        setPreviewUrl('');
                                    }}
                                    className="text-sm text-gray-600 mt-4 hover:text-gray-800"
                                >
                                    Skip for now
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Step 3: Chatbot Personalization */}
                    {currentStep === 3 && (
                        <div className="space-y-6">
                            <div className="flex items-center gap-3 mb-6">
                                <MessageSquare className="text-blue-600" size={28} />
                                <h2 className="text-2xl font-bold text-gray-800">Chatbot Settings</h2>
                            </div>

                            <div className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Conversation Tone
                                    </label>
                                    <select
                                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                        value={profileData.chatbotTone}
                                        onChange={(e) =>
                                            setProfileData({ ...profileData, chatbotTone: e.target.value })
                                        }
                                    >
                                        <option value="friendly">Friendly & Warm</option>
                                        <option value="professional">Professional</option>
                                        <option value="casual">Casual</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Response Length
                                    </label>
                                    <select
                                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                        value={profileData.chatbotResponseLength}
                                        onChange={(e) =>
                                            setProfileData({
                                                ...profileData,
                                                chatbotResponseLength: e.target.value,
                                            })
                                        }
                                    >
                                        <option value="brief">Brief & Concise</option>
                                        <option value="medium">Medium</option>
                                        <option value="detailed">Detailed</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Language
                                    </label>
                                    <select
                                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                        value={profileData.chatbotLanguage}
                                        onChange={(e) =>
                                            setProfileData({ ...profileData, chatbotLanguage: e.target.value })
                                        }
                                    >
                                        <option value="en">English</option>
                                        <option value="fr">French</option>
                                        <option value="ar">Arabic</option>
                                    </select>
                                </div>

                                <div className="space-y-3 pt-4">
                                    <label className="flex items-center gap-3 cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={profileData.voiceEnabled}
                                            onChange={(e) =>
                                                setProfileData({
                                                    ...profileData,
                                                    voiceEnabled: e.target.checked,
                                                })
                                            }
                                            className="w-5 h-5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                                        />
                                        <span className="text-gray-700">Enable voice input</span>
                                    </label>

                                    <label className="flex items-center gap-3 cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={profileData.medicalTerms}
                                            onChange={(e) =>
                                                setProfileData({
                                                    ...profileData,
                                                    medicalTerms: e.target.checked,
                                                })
                                            }
                                            className="w-5 h-5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                                        />
                                        <span className="text-gray-700">Simplify medical terms</span>
                                    </label>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Navigation Buttons */}
                <div className="flex justify-between mt-8 pt-6 border-t">
                    <button
                        onClick={handleBack}
                        disabled={currentStep === 1}
                        className="flex items-center gap-2 px-6 py-3 text-gray-600 hover:text-gray-800 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        <ChevronLeft size={20} />
                        Back
                    </button>

                    {currentStep < totalSteps ? (
                        <button
                            onClick={handleNext}
                            className="flex items-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors"
                        >
                            Next
                            <ChevronRight size={20} />
                        </button>
                    ) : (
                        <button
                            onClick={handleComplete}
                            disabled={loading}
                            className="flex items-center gap-2 bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
                        >
                            {loading ? 'Completing...' : 'Complete Setup'}
                            <Check size={20} />
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
