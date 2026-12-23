import React from "react";
import HeroSection from "../components/HeroSection/HeroSection";
import VideoSection from "../components/VideoSection/VideoSection";
import MusicSection from "../components/MusicSection/MusicSection";
import BandMembersSection from "../components/BandMembersSection/BandMembersSection";
import SocialLogos from "../components/Socials/SocialLogos";
import Footer from "../components/Footer/Footer";
import './styles.css';
import useReleases from '../utils/useReleases';

const Home = () => {
    const { releases, now } = useReleases();
    return (
        <div className='home-redesign'>
            {/* Hero Section - First impression with band identity + visualizer */}
            <HeroSection releases={releases} now={now} />
            
            {/* Live Performance Video + Upcoming Shows - Promote shows */}
            <VideoSection />
            
            {/* Music Catalog - Full discography */}
            <MusicSection releases={releases} now={now} />
            
            {/* Band Members - Meet the team */}
            <BandMembersSection />
            
            {/* Social Media Links - Build following */}
            <div className="social-links-section">
                <h2 className="social-section-title">CONNECT WITH US</h2>
                <SocialLogos floating={false} />
                <p className="contact-line">
                    For bookings and inquiries &mdash;{" "}
                    <a href="mailto:naturosynth@gmail.com">mgmt@naturosynth.com</a>
                    {" "}or{" "}
                    <a href="https://www.instagram.com/naturosynth/" target="_blank" rel="noopener noreferrer">DM us on Instagram</a>
                </p>
            </div>
            
            {/* Footer */}
            <Footer />
        </div>
    );
};

export default Home;
