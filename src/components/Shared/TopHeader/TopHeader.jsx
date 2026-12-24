import React from 'react';
import './index.css';
import { FaPhoneAlt, FaInstagram, FaFacebookF } from "react-icons/fa";

const TopHeader = () => {
    return (
        <div id="topbar" className="d-flex align-items-center fixed-top">
            <div className="container d-flex justify-content-between">
                <div className="contact-info d-flex align-items-center">
                    <FaPhoneAlt className='contact-icon'/> <span>+91 88888 87536</span> 
                </div>
                <div className="d-none d-lg-flex social-links align-items-center">
                    <a href="https://www.instagram.com/avinya.diagnostics/" target='_blank' rel="noopener noreferrer" className="instagram"><FaInstagram /></a>
                    <a href="https://www.facebook.com/share/1FSycvCcWF/?mibextid=wwXIfr" target='_blank' rel="noopener noreferrer" className="facebook"><FaFacebookF /></a>
                </div>
            </div>
        </div>
    );
};
export default TopHeader;