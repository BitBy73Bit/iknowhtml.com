<?php
/**
 * Yii Application Config
 *
 * Edit this file at your own risk!
 *
 * The array returned by this file will get merged with
 * vendor/craftcms/cms/src/config/app.php and app.[web|console].php, when
 * Craft's bootstrap script is defining the configuration for the entire
 * application.
 *
 * You can define custom modules and system components, and even override the
 * built-in system components.
 *
 * If you want to modify the application config for *only* web requests or
 * *only* console requests, create an app.web.php or app.console.php file in
 * your config/ folder, alongside this one.
 *
 * Read more about application configuration:
 * @link https://craftcms.com/docs/5.x/reference/config/app.html
 */

use craft\helpers\App;

$config = [
    'id' => App::env('CRAFT_APP_ID') ?: 'CraftCMS',
];

// Locally, send all mail to DDEV's Mailpit instead of Postmark, so trying the
// submit form (by hand or in tests/e2e) never emails a real inbox. This has to
// happen after plugins load: the Emails plugin replaces Craft's mailer with one
// built from the project-config transport (Postmark) when it initialises.
if (App::env('CRAFT_ENVIRONMENT') === 'dev' && App::env('MAILPIT_SMTP_HOSTNAME')) {
    yii\base\Event::on(craft\services\Plugins::class, craft\services\Plugins::EVENT_AFTER_LOAD_PLUGINS, function() {
        $adapter = craft\helpers\MailerHelper::createTransportAdapter(craft\mail\transportadapters\Smtp::class, [
            'host' => App::env('MAILPIT_SMTP_HOSTNAME'),
            'port' => App::env('MAILPIT_SMTP_PORT'),
        ]);
        Craft::$app->getMailer()->setTransport($adapter->defineTransport());
    });
}

return $config;
