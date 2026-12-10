<?php

namespace App\Mail;

use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Address;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

class StNotice extends Mailable
{
    public function __construct(private string $recipientAddress, private array $noticeData) {}

    public function envelope(): Envelope
    {
        return new Envelope(from: new Address(config('public_services.mail_from'), 'UT Palembang'),
            to: [new Address($this->recipientAddress)], subject: '[Pengajuan ST] '.$this->noticeData['notice']['title']);
    }

    public function content(): Content
    {
        return new Content(view: 'mail.portal-notice', text: 'mail.portal-notice-text', with: $this->noticeData);
    }
}
