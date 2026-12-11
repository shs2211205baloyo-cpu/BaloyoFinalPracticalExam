import { CONTACT_EMAIL, CONTACT_TO_EMAIL, RESEND_API_KEY } from 'astro:env/server';
import { Resend } from 'resend';

export const prerender = false;

const getTextField = (formData, fieldName) => {
	const value = formData.get(fieldName);
	return typeof value === 'string' ? value.trim() : '';
};

export async function POST({ request, redirect }) {
	let formData;
	try {
		formData = await request.formData();
	} catch (error) {
		console.error('Could not parse contact form submission.', error);
		return redirect('/error', 303);
	}

	if (formData.get('website')) {
		return redirect('/thanks', 303);
	}

	const name = getTextField(formData, 'name');
	const email = getTextField(formData, 'email');
	const message = getTextField(formData, 'message');
	const emailLooksValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

	if (
		!name ||
		!emailLooksValid ||
		!message ||
		name.length > 100 ||
		email.length > 254 ||
		message.length > 2000
	) {
		return redirect('/error', 303);
	}

	const recipient = CONTACT_TO_EMAIL || CONTACT_EMAIL;
	if (!RESEND_API_KEY || !recipient) {
		console.error('Missing RESEND_API_KEY or contact recipient email.');
		return redirect('/error', 303);
	}

	const resend = new Resend(RESEND_API_KEY);
	try {
		const { error } = await resend.emails.send({
			from: 'Siquijor Island Guide <onboarding@resend.dev>',
			to: recipient,
			replyTo: email,
			subject: 'New message from the Siquijor Island Guide',
			text: `Name: ${name}\nEmail: ${email}\n\n${message}`,
		});

		if (error) {
			console.error('Resend could not deliver the contact message.', error);
			return redirect('/error', 303);
		}
	} catch (error) {
		console.error('Resend request failed while sending a contact message.', error);
		return redirect('/error', 303);
	}

	return redirect('/thanks', 303);
}
