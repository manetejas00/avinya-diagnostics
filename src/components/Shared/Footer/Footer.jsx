import React from 'react';
import './Footer.css';
import logo from '../../../images/logo.png';
import { Link } from 'react-router-dom';
import { FaPhoneAlt, FaEnvelope, FaInstagram, FaFacebookF } from 'react-icons/fa';

const Footer = () => {
	return (
		<footer className="footer">
			<div className="footer-bottom">
				<div className="container">
					<div className="row align-items-center">
						<div className="col-12">
							<p className="footer-copyright">
								&copy; {new Date().getFullYear()} Avinya Diagnostics. All rights reserved.
							</p>
						</div>
					</div>
				</div>
			</div>
			<div className="footer-top">
				<div className="container">
					<div className="row g-4">
						<div className="col-12 col-sm-6 col-lg-3">
							<div className="footer-widget footer-about">
								<div className="footer-logo">
									<Link to="/">
										<img src={logo} alt="Avinya Diagnostics logo" className="footer-logo__img" />
									</Link>
								</div>
								<p className="footer-about__text">
									Precision in Every Diagnosis.
								</p>
							</div>
						</div>
						<div className="col-12 col-sm-6 col-lg-3">
							<div className="footer-widget footer-menu">
								<h3 className="footer-title">Contact</h3>
								<ul className="footer-list">
									<li>
									<FaPhoneAlt className="footer-list__icon" /> 
									<span>+91 88888 87536</span> 
									<Link to="tel:+918888887536">Call</Link>
								</li>
									<li><FaInstagram className="footer-list__icon" /> <Link href="https://www.instagram.com/avinya.diagnostics/" target="_blank" rel="noopener">@avinya.diagnostics</Link></li>
									<li><FaFacebookF className="footer-list__icon" /> <Link href="https://www.facebook.com/share/1FSycvCcWF/?mibextid=wwXIfr" target="_blank" rel="noopener">Avinya Diagnostics</Link></li>
								</ul>
							</div>
						</div>
					</div>
				</div>
			</div>
		</footer>
	);
};

export default Footer;
