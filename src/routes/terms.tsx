import {createFileRoute} from '@tanstack/react-router';
import {PolicyPage} from '@/components/campus/PolicyPage';
import {pageHead} from '@/lib/campus/queries';
const title="Terms of use & ownership.";
const intro="My Campulse is owned and operated by Vicenza Enterprise. These terms protect the platform, its brand and its community.";
export const Route=createFileRoute('/terms')({head:()=>pageHead(title,intro),component:()=> <PolicyPage title={title} intro={intro} sections={[
{title:"Who owns My Campulse",text:"My Campulse, mycampulse.app and The Student Signal are owned and operated by Vicenza Enterprise. All rights reserved."},
{title:"Our intellectual property",text:"The My Campulse name, logo, tagline, design, page layouts, software, academic adviser, practice and exam engine, Campus Battle, lecturer tools and all original content are the exclusive property of Vicenza Enterprise and are protected by copyright and trademark law."},
{title:"What is not allowed",text:"You may not copy, clone, rebrand, resell, mirror or rehost My Campulse or any part of it; load it inside another website; scrape or bulk-download its content; or present yourself as the owner or an official operator of My Campulse."},
{title:"Your content",text:"You keep ownership of what you post. By posting you allow My Campulse to display it on the platform. You must only post content you have the right to share."},
{title:"Official channels",text:"The only official My Campulse website is mycampulse.app and its subdomains. Any other site using the My Campulse name or look is not ours. Report impersonation through Corrections & complaints."},
{title:"Independence from OAU",text:"My Campulse is an independent student platform and is not an official website of Obafemi Awolowo University."},
{title:"Enforcement",text:"Vicenza Enterprise may suspend accounts, remove content and take legal action, including takedown requests, against anyone who breaches these terms."}
]}/>});
