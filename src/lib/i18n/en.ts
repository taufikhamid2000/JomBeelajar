import { about } from './en/about';
import { apiDocs } from './en/apiDocs';
import { app } from './en/app';
import { author } from './en/author';
import { core } from './en/core';
import { errors } from './en/errors';
import { explore } from './en/explore';
import { learn } from './en/learn';
import { profile } from './en/profile';
import { quiz } from './en/quiz';
import { ranks } from './en/ranks';
import { rewards } from './en/rewards';
import { settings } from './en/settings';

export const en = { ...core, about, apiDocs, app, author, errors, explore, learn, profile, quiz, ranks, rewards, settings };

export type Dict = typeof en;
